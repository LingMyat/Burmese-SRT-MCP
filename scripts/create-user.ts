import crypto from "crypto";
import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error("❌ Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local or environment.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { persistSession: false },
});

// Parse command line arguments: e.g. npm run create-user -- --name "Ko Aung" --days 30 --email "aung@example.com"
function parseArgs() {
  const args = process.argv.slice(2);
  let name = "Gemini User";
  let days = 30;
  let email: string | undefined = undefined;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--name" && args[i + 1]) {
      name = args[i + 1];
      i++;
    } else if (args[i] === "--days" && args[i + 1]) {
      days = parseInt(args[i + 1], 10) || 30;
      i++;
    } else if (args[i] === "--email" && args[i + 1]) {
      email = args[i + 1];
      i++;
    }
  }

  return { name, days, email };
}

async function main() {
  const { name, days, email } = parseArgs();

  // Generate unique Client ID and Client Secret
  const randomSuffix = crypto.randomBytes(4).toString("hex");
  const clientId = `burmese_usr_${randomSuffix}`;
  const rawSecret = `sec_${crypto.randomBytes(16).toString("hex")}`;

  // Hash the secret
  const secretHash = await bcrypt.hash(rawSecret, 10);

  // Calculate expiration date
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + days);

  console.log(`\nCreating MCP client license for "${name}" (valid for ${days} days)...`);

  const { data, error } = await supabase
    .from("mcp_users")
    .insert({
      name,
      email: email || null,
      client_id: clientId,
      client_secret_hash: secretHash,
      expires_at: expiresAt.toISOString(),
      is_active: true,
      notes: `Created via CLI script. Valid for ${days} days.`,
    })
    .select()
    .single();

  if (error) {
    console.error("❌ Failed to create user in Supabase:", error.message);
    process.exit(1);
  }

  console.log("\n=======================================================");
  console.log("🎉 CLIENT LICENSE CREATED SUCCESSFULLY!");
  console.log("=======================================================");
  console.log(`Name:           ${name}`);
  if (email) console.log(`Email:          ${email}`);
  console.log(`Client ID:      ${clientId}`);
  console.log(`Client Secret:  ${rawSecret}`);
  console.log(`Expires At:     ${expiresAt.toISOString().split("T")[0]} (${days} days)`);
  console.log("=======================================================");
  console.log("👉 Copy and give the Client ID & Client Secret to your user.");
  console.log("⚠️ Make sure to save the Client Secret now; it cannot be retrieved again.\n");
}

main().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});
