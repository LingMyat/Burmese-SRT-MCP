import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseUrl = process.env.SUPABASE_URL || "";
  const hasServiceKey = !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  const isPlaceholderUrl = supabaseUrl.includes("placeholder");

  // 1. Check environment variables
  if (!supabaseUrl || isPlaceholderUrl || !hasServiceKey) {
    return NextResponse.json({
      status: "error",
      message: "Supabase environment variables are missing or set to placeholder in Vercel.",
      details: {
        SUPABASE_URL: supabaseUrl ? (isPlaceholderUrl ? "⚠️ Set to placeholder.supabase.co" : "✅ Set") : "❌ Missing",
        SUPABASE_SERVICE_ROLE_KEY: hasServiceKey ? "✅ Set" : "❌ Missing",
        JWT_SECRET: process.env.JWT_SECRET ? "✅ Set" : "⚠️ Missing (using fallback)",
      },
    });
  }

  // 2. Test database query
  try {
    const { data: users, error, count } = await supabaseAdmin
      .from("mcp_users")
      .select("id, name, client_id, expires_at, is_active, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      return NextResponse.json({
        status: "error",
        message: `Database connection error: ${error.message}`,
        hint: error.hint || "Make sure you ran the SQL schema in Supabase SQL editor.",
        details: {
          SUPABASE_URL: "✅ Valid URL format",
          table: "mcp_users",
        },
      });
    }

    return NextResponse.json({
      status: "success",
      message: "Successfully connected to Supabase!",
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
