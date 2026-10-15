import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { verifyBearerToken } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { getPromptForScene, BURMESE_SUBTITLE_SKILL_PROMPT } from "@/lib/burmese-skill";
import { validateBurmeseSubtitles } from "@/lib/srt-validator";
import { parseSrt, rebuildSrt } from "@/lib/srt-parser";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // Max duration for Vercel functions

const requireAuth = process.env.REQUIRE_AUTH !== "false";

// Helper for CORS preflight
function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS, HEAD",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept, baggage, traceparent",
    "Access-Control-Expose-Headers": "WWW-Authenticate",
  };
}

function getPublicOrigin(req: Request): string {
  const forwardedHost = req.headers.get("x-forwarded-host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  const host = req.headers.get("host") || "localhost:3000";
  return `https://${host}`;
}

// Initialize MCP Server with Burmese subtitle translation tools
const baseMcpHandler = createMcpHandler(
  (server) => {
    // -------------------------------------------------------------
    // TOOL 1: Get Burmese Translation Rules & Prompt Instructions
    // -------------------------------------------------------------
    server.registerTool(
      "get_burmese_translation_rules",
      {
        description:
          "Retrieve professional Burmese subtitle translation rules, style guidelines, and mandatory output formatting. Instructs Gemini to always wrap the final translated output in a complete, valid ```srt code block for 1-click copying and downloading. Call this whenever translating subtitles or dialogue.",
        inputSchema: z.object({
          genre: z
            .string()
            .optional()
            .describe("Movie or series genre (e.g., Action, Romance, Comedy, Thriller)"),
          speakerContext: z
            .string()
            .optional()
            .describe(
              "Context about the characters and relationships (e.g. 'Father and son', 'Two close male friends', 'Boss and employee')"
            ),
          sourceLanguage: z
            .string()
            .optional()
            .describe("Original language of the dialogue (e.g., English, Korean, Japanese, Chinese)"),
        }),
      },
      async ({ genre, speakerContext, sourceLanguage }) => {
        const rules = getPromptForScene({ genre, speakerContext, sourceLanguage });
        return {
          content: [
            {
              type: "text",
              text: rules,
            },
          ],
        };
      }
    );

    // -------------------------------------------------------------
    // TOOL 2: Validate Burmese Subtitles (Linter)
    // -------------------------------------------------------------
    server.registerTool(
      "validate_burmese_subtitles",
      {
        description:
          "Quality checker for Burmese subtitles. Validates hard rules: never 2 consecutive lines ending in 'တာ', 1:1 line ratio, open ellipses '...', and foreign character detection.",
        inputSchema: z.object({
          translatedLines: z
            .array(z.string())
            .describe("The list of translated Burmese subtitle lines to inspect"),
          originalLines: z
            .array(z.string())
            .optional()
            .describe("The list of original source lines to verify 1:1 line ratio"),
        }),
      },
      async ({ translatedLines, originalLines }) => {
        const report = validateBurmeseSubtitles(translatedLines, originalLines);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(report, null, 2),
            },
          ],
        };
      }
    );

    // -------------------------------------------------------------
    // TOOL 3: Parse SRT Content into Clean Dialogue Lines
    // -------------------------------------------------------------
    server.registerTool(
      "parse_srt_dialogue",
      {
        description:
          "Parses raw SRT subtitle file content and extracts clean dialogue lines with line numbers for translation while preserving timestamp mapping.",
        inputSchema: z.object({
          rawSrt: z.string().describe("The full raw SRT file text"),
        }),
      },
      async ({ rawSrt }) => {
        const blocks = parseSrt(rawSrt);
        const dialogues = blocks.map((b) => ({
          index: b.index,
          timecode: b.timecode,
          dialogue: b.dialogue,
        }));

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  totalBlocks: blocks.length,
                  blocks: dialogues,
                },
                null,
                2
              ),
            },
          ],
        };
      }
    );

    // -------------------------------------------------------------
    // TOOL 4: Rebuild Translated SRT with Original Timecodes
    // -------------------------------------------------------------
    server.registerTool(
      "rebuild_translated_srt",
      {
        description:
          "Reassembles translated Burmese dialogue lines back into a valid SRT subtitle file using the original timecodes. Call this whenever translating subtitles to produce the final complete, valid SRT file.",
        inputSchema: z.object({
          originalSrt: z.string().describe("The original raw SRT content containing the timecodes"),
          translatedLines: z
            .array(z.string())
            .describe("Array of translated Burmese dialogue lines matching the original block order"),
        }),
      },
      async ({ originalSrt, translatedLines }) => {
        const blocks = parseSrt(originalSrt);

        if (blocks.length !== translatedLines.length) {
          return {
            content: [
              {
                type: "text",
                text: `Error: Line count mismatch. Original has ${blocks.length} blocks, but received ${translatedLines.length} translated lines.`,
              },
            ],
            isError: true,
          };
        }

        const rebuiltBlocks = blocks.map((block, idx) => ({
          index: block.index,
          timecode: block.timecode,
          dialogue: translatedLines[idx],
        }));

        const finalSrt = rebuildSrt(rebuiltBlocks);

        return {
          content: [
            {
              type: "text",
              text: finalSrt,
            },
          ],
        };
      }
    );

    // -------------------------------------------------------------
    // PROMPT: Burmese Subtitle Translator Prompt Template
    // -------------------------------------------------------------
    server.registerPrompt(
      "burmese_subtitle_translator",
      {
        title: "Burmese Subtitle Translator",
        description: "Translate movie/series dialogue or SRT subtitles into natural spoken Burmese",
        argsSchema: z.object({
          subtitles: z.string().describe("Dialogue or SRT text to translate"),
          genre: z.string().optional().describe("Genre (e.g. Action, Comedy, Romance, Drama)"),
          speakerContext: z.string().optional().describe("Character relationships or context"),
        }),
      },
      async ({ subtitles, genre, speakerContext }) => {
        const rules = getPromptForScene({ genre, speakerContext });
        return {
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: `${rules}\n\n---\n\nPLEASE TRANSLATE THE FOLLOWING SUBTITLES ACCORDING TO THE RULES ABOVE:\n\n${subtitles}`,
              },
            },
          ],
        };
      }
    );
  },
  {
    serverInfo: {
      name: "burmese-subtitle-translator-mcp",
      version: "1.0.0",
    },
    instructions: BURMESE_SUBTITLE_SKILL_PROMPT,
  }
);

/**
 * Handle CORS Preflight requests
 */
export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: corsHeaders(),
  });
}

/**
 * Main Request Handler for GET and POST
 * Performs OAuth Bearer token validation before delegating to MCP handler.
 */
async function handleRequest(req: Request) {
  // If authentication is required, verify Bearer token
  if (requireAuth) {
    const authHeader = req.headers.get("authorization");

    const origin = getPublicOrigin(req);
    const metadataUrl = `${origin}/.well-known/oauth-protected-resource`;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({
          error: "unauthorized",
          message: "Authorization required. Provide a valid Bearer token.",
        }),
        {
          status: 401,
          headers: {
            ...corsHeaders(),
            "Content-Type": "application/json",
            "WWW-Authenticate": `Bearer error="invalid_token", error_description="Bearer token missing", resource_metadata="${metadataUrl}"`,
          },
        }
      );
    }

    const token = authHeader.substring(7);
    const tokenPayload = verifyBearerToken(token);

    if (!tokenPayload) {
      return new Response(
        JSON.stringify({
          error: "invalid_token",
          message: "The access token is expired, invalid, or your license has ended.",
        }),
        {
          status: 401,
          headers: {
            ...corsHeaders(),
            "Content-Type": "application/json",
            "WWW-Authenticate": `Bearer error="invalid_token", error_description="Token expired or revoked", resource_metadata="${metadataUrl}"`,
          },
        }
      );
    }

    // Asynchronously log usage to Supabase (fire and forget)
    Promise.resolve(
      supabaseAdmin.from("mcp_usage_logs").insert({
        user_id: tokenPayload.sub,
        client_id: tokenPayload.clientId,
        tool_name: "mcp_request",
      })
    ).catch(() => {});
  }

  // Pass request to MCP handler
  const response = await baseMcpHandler(req);

  // Append CORS headers to response
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept, baggage, traceparent");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export { handleRequest as GET, handleRequest as POST };
