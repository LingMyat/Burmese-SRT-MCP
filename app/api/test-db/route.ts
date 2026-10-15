import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  const isPlaceholderUrl = supabaseUrl.includes("placeholder");
  const isPublishableKey = serviceKey.startsWith("sb_publishable_") || serviceKey.startsWith("pk_");

  // 1. Check environment variables
  if (!supabaseUrl || isPlaceholderUrl || !serviceKey || serviceKey.includes("placeholder")) {
    return NextResponse.json({
      status: "error",
      message: "Supabase environment variables are missing or commented out.",
      hint: "Make sure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are uncommented in your .env / Vercel settings.",
      details: {
        SUPABASE_URL: supabaseUrl ? (isPlaceholderUrl ? "⚠️ Placeholder URL" : "✅ Configured") : "❌ Missing",
        SUPABASE_SERVICE_ROLE_KEY: serviceKey ? "✅ Configured" : "❌ Missing",
      },
    });
  }

  // 2. Warn if using publishable key instead of service_role secret
  if (isPublishableKey) {
    return NextResponse.json({
      status: "error",
      message: "⚠️ You are using the 'Publishable / Anon' key instead of the 'service_role' secret!",
      hint: "Because Row Level Security (RLS) is enabled, the publishable key is BLOCKED from seeing user records (it returns 0 users). Go to Supabase -> Project Settings -> API -> copy the 'service_role' secret (starts with eyJ... or sb_secret_) and paste it as SUPABASE_SERVICE_ROLE_KEY.",
      details: {
        KeyType: "❌ Publishable key (Blocked by RLS)",
        RequiredKey: "service_role secret (bypasses RLS)",
      },
    });
  }

  // 3. Test database query
  try {
    const { data: users, error, count } = await supabaseAdmin
      .from("mcp_users")
      .select("id, name, client_id, expires_at, is_active, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      return NextResponse.json({
        status: "error",
        message: `Database query error: ${error.message}`,
        hint: error.hint || "Make sure the mcp_users table exists in your Supabase database.",
      });
    }

    return NextResponse.json({
      status: "success",
      message: "Successfully connected to Supabase!",
      authMode: process.env.REQUIRE_AUTH === "false" ? "free" : "protected",
      userCount: count ?? users.length,
      users: users.map((u) => ({
        ...u,
        isExpired: new Date() > new Date(u.expires_at),
      })),
    });
  } catch (err: any) {
    return NextResponse.json({
      status: "error",
      message: `Unexpected error connecting to Supabase: ${err?.message || String(err)}`,
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { client_id, client_secret } = await req.json();

    if (!client_id || !client_secret) {
      return NextResponse.json({
        valid: false,
        message: "Both client_id and client_secret are required.",
      });
    }

    const { data: user, error } = await supabaseAdmin
      .from("mcp_users")
      .select("*")
      .eq("client_id", client_id)
      .single();

    if (error || !user) {
      return NextResponse.json({
        valid: false,
        message: `Client ID '${client_id}' not found in database.`,
        error: error?.message,
      });
    }

    const isMatch = await bcrypt.compare(client_secret, user.client_secret_hash);
    const isExpired = new Date() > new Date(user.expires_at);

    return NextResponse.json({
      valid: isMatch && !isExpired && user.is_active,
      isMatch,
      isExpired,
      isActive: user.is_active,
      user: {
        id: user.id,
        name: user.name,
        client_id: user.client_id,
        expires_at: user.expires_at,
      },
      message: !isMatch
        ? "❌ Client Secret does not match the database hash."
        : isExpired
        ? "❌ This user license has expired."
        : !user.is_active
        ? "❌ This user account is deactivated."
        : "✅ Credentials are valid and active!",
    });
  } catch (err: any) {
    return NextResponse.json({
      valid: false,
      message: `Error verifying credentials: ${err?.message || String(err)}`,
    });
  }
}
