import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { name, days = 30, secret } = await req.json();

    const randomSuffix = crypto.randomBytes(4).toString("hex");
    const clientId = `burmese_usr_${randomSuffix}`;
    const rawSecret = secret || `sec_${crypto.randomBytes(16).toString("hex")}`;
    const clientName = name || `User_${randomSuffix}`;

    const secretHash = await bcrypt.hash(rawSecret, 10);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (parseInt(days, 10) || 30));

    const { data: user, error } = await supabaseAdmin
      .from("mcp_users")
      .insert({
        name: clientName,
        client_id: clientId,
        client_secret_hash: secretHash,
        expires_at: expiresAt.toISOString(),
        is_active: true,
        notes: "Created via Web UI Diagnostic Tool",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({
        success: false,
        message: `Failed to insert user into Supabase: ${error.message}`,
      });
    }

    return NextResponse.json({
      success: true,
      message: `User '${clientName}' created successfully!`,
      user: {
        id: user.id,
        name: user.name,
        client_id: clientId,
        client_secret: rawSecret,
        expires_at: expiresAt.toISOString().split("T")[0],
      },
    });
  } catch (err: any) {
    return NextResponse.json({
      success: false,
      message: `Unexpected error: ${err?.message || String(err)}`,
    });
  }
}
