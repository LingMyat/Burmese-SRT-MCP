import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { supabaseAdmin } from "./supabase";

export interface McpUser {
  id: string;
  name: string;
  email?: string;
  client_id: string;
  client_secret_hash: string;
  expires_at: string;
  is_active: boolean;
}

export interface AuthValidationResult {
  valid: boolean;
  user?: McpUser;
  error?: string;
  errorDescription?: string;
  statusCode?: number;
}

export interface TokenPayload {
  sub: string;
  clientId: string;
  expiresAt: string;
  name: string;
  iat?: number;
  exp?: number;
}

const JWT_SECRET = process.env.JWT_SECRET || "gemini-mcp-default-secret-change-in-prod";

/**
 * Validates OAuth Client ID and Client Secret against Supabase,
 * checking account active status and expiration date.
 */
export async function validateClientCredentials(
  clientId: string,
  clientSecret: string
): Promise<AuthValidationResult> {
  if (!clientId || !clientSecret) {
    return {
      valid: false,
      error: "invalid_request",
      errorDescription: "client_id and client_secret are required",
      statusCode: 400,
    };
  }

  const { data: user, error } = await supabaseAdmin
    .from("mcp_users")
    .select("*")
    .eq("client_id", clientId)
    .single();

  if (error || !user) {
    return {
      valid: false,
      error: "invalid_client",
      errorDescription: "Invalid Client ID or Client Secret",
      statusCode: 401,
    };
  }

  // Check if secret matches
  const isMatch = await bcrypt.compare(clientSecret, user.client_secret_hash);
  if (!isMatch) {
    return {
      valid: false,
      error: "invalid_client",
      errorDescription: "Invalid Client ID or Client Secret",
      statusCode: 401,
    };
  }

  // Check if account is active
  if (!user.is_active) {
    return {
      valid: false,
      error: "unauthorized_client",
      errorDescription: "This account has been deactivated or suspended",
      statusCode: 403,
    };
  }

  // Check license expiration date
  const now = new Date();
  const expiresAt = new Date(user.expires_at);

  if (now > expiresAt) {
    const formattedDate = expiresAt.toISOString().split("T")[0];
    return {
      valid: false,
      error: "access_denied",
      errorDescription: `Subscription expired on ${formattedDate}. Please renew your license.`,
      statusCode: 403,
    };
  }

  return {
    valid: true,
    user: user as McpUser,
  };
}

/**
 * Issues a signed JWT access token for Gemini.
 */
export function issueAccessToken(user: McpUser): {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
} {
  const now = Math.floor(Date.now() / 1000);
  const userExpirySec = Math.floor(new Date(user.expires_at).getTime() / 1000);

  // Default token lifespan: 24 hours, but never exceeds user's license expiry
  const maxLifetime = 24 * 60 * 60; // 86400s
  const remainingLicenseTime = Math.max(0, userExpirySec - now);
  const expiresIn = Math.min(maxLifetime, remainingLicenseTime);

  const payload: TokenPayload = {
    sub: user.id,
    clientId: user.client_id,
    expiresAt: user.expires_at,
    name: user.name,
  };

  const accessToken = jwt.sign(payload, JWT_SECRET, {
    expiresIn,
  });

  return {
    accessToken,
    tokenType: "Bearer",
    expiresIn,
  };
}

/**
 * Verifies a Bearer token received from Gemini requests.
 */
export function verifyBearerToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;

    // Double check user license expiry embedded in token
    if (new Date() > new Date(decoded.expiresAt)) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}
