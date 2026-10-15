import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const JWT_SECRET = process.env.JWT_SECRET || "gemini-mcp-default-secret-change-in-prod";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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
 * OAuth 2.0 Authorization Endpoint for Gemini.
 * Gemini redirects here with:
 * ?client_id=...&redirect_uri=...&response_type=code&state=...&code_challenge=...
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const clientId = url.searchParams.get("client_id") || "";
  const redirectUri = url.searchParams.get("redirect_uri") || "";
  const state = url.searchParams.get("state") || "";
  const codeChallenge = url.searchParams.get("code_challenge") || "";
  const codeChallengeMethod = url.searchParams.get("code_challenge_method") || "S256";

  if (!clientId || !redirectUri) {
    return new NextResponse(
      "<html><body style='font-family: sans-serif; background: #0f172a; color: #fff; padding: 40px;'><h2>Missing client_id or redirect_uri</h2></body></html>",
      { status: 400, headers: { "Content-Type": "text/html" } }
    );
  }

  // 1. Verify that the client exists and is active in Supabase
  const { data: user, error } = await supabaseAdmin
    .from("mcp_users")
    .select("id, name, client_id, expires_at, is_active")
    .eq("client_id", clientId)
    .single();

  if (error || !user) {
    const errorUrl = new URL(redirectUri);
    errorUrl.searchParams.set("error", "invalid_client");
    errorUrl.searchParams.set("error_description", "Client ID not found in database");
    if (state) errorUrl.searchParams.set("state", state);
    return NextResponse.redirect(errorUrl.toString());
  }

  if (!user.is_active) {
    const errorUrl = new URL(redirectUri);
    errorUrl.searchParams.set("error", "unauthorized_client");
    errorUrl.searchParams.set("error_description", "This license has been deactivated");
    if (state) errorUrl.searchParams.set("state", state);
    return NextResponse.redirect(errorUrl.toString());
  }

  if (new Date() > new Date(user.expires_at)) {
    const errorUrl = new URL(redirectUri);
    errorUrl.searchParams.set("error", "access_denied");
    errorUrl.searchParams.set("error_description", "Subscription license has expired");
    if (state) errorUrl.searchParams.set("state", state);
    return NextResponse.redirect(errorUrl.toString());
  }

  // 2. Generate a secure, short-lived authorization code (valid for 5 minutes)
  const authCodePayload = {
    type: "auth_code",
    userId: user.id,
    clientId: user.client_id,
    redirectUri,
    codeChallenge,
    codeChallengeMethod,
  };

  const authCode = jwt.sign(authCodePayload, JWT_SECRET, {
    expiresIn: "5m",
  });

  // 3. Complete the authorization by redirecting back to Gemini callback
  const callbackUrl = new URL(redirectUri);
  callbackUrl.searchParams.set("code", authCode);
  if (state) {
    callbackUrl.searchParams.set("state", state);
  }

  return NextResponse.redirect(callbackUrl.toString());
}
