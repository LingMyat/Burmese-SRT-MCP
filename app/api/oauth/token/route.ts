import { NextRequest, NextResponse } from "next/server";
import { validateClientCredentials, issueAccessToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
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
 * Receives Client ID and Client Secret from Gemini,
 * verifies account validity & expiration in Supabase,
 * and issues a signed Bearer Access Token.
 */
export async function POST(req: NextRequest) {
  try {
    let clientId = "";
    let clientSecret = "";

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const json = await req.json();
      clientId = json.client_id || json.clientId || "";
      clientSecret = json.client_secret || json.clientSecret || "";
    } else if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await req.formData();
      clientId = (formData.get("client_id") as string) || "";
      clientSecret = (formData.get("client_secret") as string) || "";
    } else {
      // Fallback: check query parameters or basic authorization header
      const url = new URL(req.url);
      clientId = url.searchParams.get("client_id") || "";
      clientSecret = url.searchParams.get("client_secret") || "";

      // Check Basic Auth header if present: Authorization: Basic base64(client_id:client_secret)
      const authHeader = req.headers.get("authorization");
      if (!clientId && authHeader?.startsWith("Basic ")) {
        const decoded = Buffer.from(authHeader.substring(6), "base64").toString("utf8");
        const [id, secret] = decoded.split(":");
        clientId = id;
        clientSecret = secret;
      }
    }

    if (!clientId || !clientSecret) {
      return NextResponse.json(
        {
          error: "invalid_request",
          error_description: "Missing client_id or client_secret",
        },
        { status: 400, headers: corsHeaders() }
      );
    }

    // Validate against Supabase (checks password hash, is_active, and expires_at)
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

    // Issue signed JWT access token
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
