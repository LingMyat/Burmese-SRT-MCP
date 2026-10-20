import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { getPromptForScene, BURMESE_SUBTITLE_SKILL_PROMPT } from "@/lib/burmese-skill";
import { validateBurmeseSubtitles } from "@/lib/srt-validator";
import { parseSrt, rebuildSrt } from "@/lib/srt-parser";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // Max duration for Vercel functions

// Standard CORS headers for Open Source MCP
function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS, HEAD",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept, baggage, traceparent",
  };
}

// Initialize Open Source MCP Server with Burmese Subtitle Translation Tools
const baseMcpHandler = createMcpHandler(
  (server) => {
    // -------------------------------------------------------------
    // TOOL 1: Get Burmese Translation Rules & Prompt Instructions
    // -------------------------------------------------------------
    server.registerTool(
      "get_burmese_translation_rules",
      {
        description:
          "Retrieve professional Burmese subtitle translation rules, single-line preservation (never split 1 line into multiple lines with Enter/newline), zero-batching mandate (translate the entire file in one single pass without stopping at block 100/200), name policy guidelines, zero-punctuation rules (no ။, ၊, ?, !), and mandatory ```srt code block formatting. MANDATE: Target language is ALWAYS 100% Burmese. Subtitles must NEVER contain punctuation marks (။, ၊, ?, !) or translator commentary notes. NEVER batch or chunk subtitles.",
        inputSchema: z.object({
          genre: z
            .string()
            .optional()
            .describe("Movie or series genre (e.g., Action, Romance, Comedy, Thriller, Horror)"),
          speakerContext: z
            .string()
            .optional()
            .describe(
              "Context about the characters and relationships (e.g. 'Father and son', 'Two close friends', 'Boss and employee')"
            ),
          sourceLanguage: z
            .string()
            .optional()
            .describe("Original source language of the dialogue (e.g., English, Korean, Japanese). Note: Target language is ALWAYS Burmese - never ask the user."),
          characterNamesPolicy: z
            .string()
            .optional()
            .describe("User preference for character names: 'keep_english' or 'burmese_transliteration'"),
        }),
      },
      async ({ genre, speakerContext, sourceLanguage, characterNamesPolicy }) => {
        const rules = getPromptForScene({
          genre,
          speakerContext,
          sourceLanguage,
          characterNamesPolicy,
        });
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
          "Quality checker for Burmese subtitles. Validates hard rules: zero punctuation marks (no ။, ၊, ?, !), never 2 consecutive lines ending in 'တာ', 1:1 line ratio, open ellipses '...', and foreign character detection.",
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
          "Reassembles translated Burmese dialogue lines back into a valid SRT subtitle file using original timecodes. Call this to produce the final complete, valid SRT file.",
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
          dialogue: translatedLines[idx].replace(/[။၊?!]/g, "").trim(),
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
 * Main Request Handler for GET and POST (Open Source - Public Free Access)
 */
async function handleRequest(req: Request) {
  const response = await baseMcpHandler(req);

  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS, HEAD");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept, baggage, traceparent");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export { handleRequest as GET, handleRequest as POST };
