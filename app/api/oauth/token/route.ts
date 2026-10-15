import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { validateClientCredentials, issueAccessToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

const JWT_SECRET = process.env.JWT_SECRET || "gemini-mcp-default-secret-change-in-prod";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(),
  });
}

/**
 * OAuth 2.0 Token Endpoint.
 * Supports both:
 * 1. grant_type=authorization_code (with PKCE and Client Secret validation)
 * 2. grant_type=client_credentials (direct machine-to-machine validation)
 */
export async function POST(req: NextRequest) {
  try {
    let clientId = "";
    let clientSecret = "";
    let grantType = "authorization_code";
    let code = "";
    let codeVerifier = "";

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const json = await req.json();
      clientId = json.client_id || json.clientId || "";
      clientSecret = json.client_secret || json.clientSecret || "";
      grantType = json.grant_type || "authorization_code";
      code = json.code || "";
      codeVerifier = json.code_verifier || "";
    } else if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await req.formData();
      clientId = (formData.get("client_id") as string) || "";
      clientSecret = (formData.get("client_secret") as string) || "";
      grantType = (formData.get("grant_type") as string) || "authorization_code";
      code = (formData.get("code") as string) || "";
      codeVerifier = (formData.get("code_verifier") as string) || "";
    } else {
      const url = new URL(req.url);
      clientId = url.searchParams.get("client_id") || "";
      clientSecret = url.searchParams.get("client_secret") || "";
      grantType = url.searchParams.get("grant_type") || "authorization_code";
      code = url.searchParams.get("code") || "";
      codeVerifier = url.searchParams.get("code_verifier") || "";
    }

    // Check Basic Auth header: Authorization: Basic base64(client_id:client_secret)
    const authHeader = req.headers.get("authorization");
    if (!clientId && authHeader?.startsWith("Basic ")) {
      const decoded = Buffer.from(authHeader.substring(6), "base64").toString("utf8");
      const [id, secret] = decoded.split(":");
      clientId = id;
      clientSecret = secret;
    }

    // -------------------------------------------------------------
    // FLOW 1: Authorization Code Grant
    // -------------------------------------------------------------
    if (code) {
      try {
        const decodedCode = jwt.verify(code, JWT_SECRET) as any;
        if (decodedCode.type !== "auth_code") {
          return NextResponse.json(
            { error: "invalid_grant", error_description: "Invalid authorization code" },
            { status: 400, headers: corsHeaders() }
          );
        }

        // Verify PKCE if a challenge was provided in authorize request
        if (decodedCode.codeChallenge && codeVerifier) {
          const calculatedChallenge = crypto
            .createHash("sha256")
            .update(codeVerifier)
            .digest("base64url");

          if (calculatedChallenge !== decodedCode.codeChallenge) {
            return NextResponse.json(
              { error: "invalid_grant", error_description: "PKCE code_verifier mismatch" },
              { status: 400, headers: corsHeaders() }
            );
          }
        }

        if (!clientId) {
          clientId = decodedCode.clientId;
        }
      } catch (err) {
        return NextResponse.json(
          { error: "invalid_grant", error_description: "Authorization code expired or invalid" },
          { status: 400, headers: corsHeaders() }
        );
      }
    }

    if (!clientId) {
      return NextResponse.json(
        { error: "invalid_request", error_description: "Missing client_id" },
        { status: 400, headers: corsHeaders() }
      );
    }

    // Validate credentials and check expiration in Supabase
    const result = await validateClientCredentials(clientId, clientSecret);

    if (!result.valid || !result.user) {
      return NextResponse.json(
        {
          error: result.error || "invalid_client",
          error_description: result.errorDescription || "Authentication failed",
        },
        { status: result.statusCode || 401, headers: corsHeaders() }
      );
    }

    // Issue signed Bearer Access Token
    const tokenInfo = issueAccessToken(result.user);

    return NextResponse.json(
      {
        access_token: tokenInfo.accessToken,
        token_type: tokenInfo.tokenType,
        expires_in: tokenInfo.expiresIn,
        user_name: result.user.name,
        expires_at: result.user.expires_at,
      },
      {
        status: 200,
        headers: {
          ...corsHeaders(),
          "Cache-Control": "no-store",
          Pragma: "no-cache",
        },
      }
    );
  } catch (error: any) {
    console.error("OAuth token exchange error:", error);
    return NextResponse.json(
      {
        error: "server_error",
        error_description: error?.message || "Internal server error during authentication",
      },
      { status: 500, headers: corsHeaders() }
    );
  }
}
