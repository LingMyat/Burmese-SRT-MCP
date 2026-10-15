# Burmese Subtitle Translator MCP Server for Gemini

A Next.js server implementing Anthropic's **Model Context Protocol (MCP)** with **StreamableHTTP** transport, designed for **Google Gemini's Custom Connected Apps**. 

It includes **Multi-User OAuth 2.0 authentication** and **license expiration dates** managed via **Supabase**.

---

## 🌟 Key Features

1. **Burmese Spoken Tone Rules (`get_burmese_translation_rules`)**: Injects strict professional subtitle guidelines (natural spoken Burmese ပြောစကား, anti-literal rules, anti-robotic, multi-line flow `...`, pronoun consistency).
2. **Automated Linter (`validate_burmese_subtitles`)**: Detects consecutive lines ending in `"တာ"`, verifies strict 1:1 line ratios, flags foreign characters, and checks open ellipses.
3. **SRT Parsing & Reconstruction (`parse_srt_dialogue`, `rebuild_translated_srt`)**: Extracts text without corrupting timestamps, and stitches translated dialogue cleanly back into valid `.srt` files.
4. **Multi-User OAuth 2.0 & Expiration**: Manage individual user licenses in Supabase with expiration dates (`expires_at`). Revoke or extend access anytime.
5. **$0 LLM API Costs**: Gemini Chat itself does the translation heavy lifting; this server only supplies the rules and utilities!

---

## 🚀 Setup & Deployment Guide

### Step 1: Set Up Supabase

1. Go to [Supabase](https://supabase.com) and create a new project.
2. Open the **SQL Editor** in your Supabase Dashboard.
3. Copy and run the contents of [`supabase/schema.sql`](./supabase/schema.sql).
4. Go to **Project Settings** -> **API**:
   - Copy **Project URL** (`SUPABASE_URL`)
   - Copy **service_role secret** (`SUPABASE_SERVICE_ROLE_KEY`)

---

### Step 2: Configure Environment Variables

Create `.env.local` for local testing (or set in Vercel project settings):

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
JWT_SECRET=super-secret-random-32-character-string
REQUIRE_AUTH=true
```

---

### Step 3: Deploy to Vercel

1. Push this repository to GitHub.
2. Import the project into [Vercel](https://vercel.com).
3. In Vercel Project Settings $\rightarrow$ **Environment Variables**, add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `JWT_SECRET`
   - `REQUIRE_AUTH=true`
4. Click **Deploy**. Your MCP server will be live at:
   `https://your-project.vercel.app/api/mcp`

---

### Step 4: Issue a Client License to a User

Run the CLI script to generate a unique **Client ID** and **Client Secret** with an expiration period:

```bash
# Valid for 30 days
npm run create-user -- --name "Ko Aung" --days 30 --email "aung@example.com"
```

The terminal will output:
```text
=======================================================
🎉 CLIENT LICENSE CREATED SUCCESSFULLY!
=======================================================
Name:           Ko Aung
Email:          aung@example.com
Client ID:      burmese_usr_a1b2c3d4
Client Secret:  sec_8f9e0a1b2c3d4e5f...
Expires At:     2026-11-15 (30 days)
=======================================================
```

---

### Step 5: Connect in Google Gemini

1. Open [Gemini Chat](https://gemini.google.com).
2. Go to **Settings** $\rightarrow$ **Connected Apps** $\rightarrow$ **Custom apps** $\rightarrow$ **Add custom app**.
3. Fill in the modal:
   - **MCP Server URL**: `https://your-project.vercel.app/api/mcp`
   - Click **Additional settings** (Show more):
     - **Client ID**: `burmese_usr_a1b2c3d4`
     - **Client secret**: `sec_8f9e0a1b2c3d4e5f...`
4. Click **Next** / **Connect**.

---

### Step 6: Using It in Gemini

In any Gemini conversation, simply say:
> *"Translate this English SRT subtitle file into natural spoken Burmese using the translator skill."*

Gemini will automatically invoke the MCP server tools, fetch the translation rules, preserve the 1:1 line ratio, avoid consecutive `"တာ"` endings, and return natural spoken Burmese!
