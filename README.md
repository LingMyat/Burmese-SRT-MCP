# Burmese Subtitle Translator MCP Server

An open-source **Model Context Protocol (MCP)** server built with **Next.js** and **StreamableHTTP**, designed for **Google Gemini Chat**.

Provides professional, natural spoken Burmese (`ပြောစကား`) subtitle and dialogue translation rules, Series continuity memory, anti-literal rules, anti-`တာ` overuse constraints, and subtitle file formatting.

---

## 🌟 Key Features

1. **Zero Configuration & 100% Free**: No database, no passwords, no tokens required. Deploy directly to Vercel and connect with 1 click.
2. **Series Continuity Memory**: Analyzes previous chat dialogue in the conversation to maintain consistent character names, family relationships, and pronouns (`ငါ/မင်း`, `ကျွန်တော်/ခင်ဗျား`, `ကိုယ်/မောင်`) across episodes.
3. **Pre-Translation Policy Check**: Pauses to ask user whether character names should stay in original English (`John, Sarah`) or be transliterated into Burmese (`ဂျွန်၊ ဆာရာ`).
4. **Natural Spoken Burmese (`ပြောစကား`)**: Translates meaning and subtext without stiff, robotic, or bookish wording (`ထောက်ထောက်ကြီး မဖြစ်စေရ`). Uncensored adult language and realistic street slang.
5. **Strict Anti-`တာ` Overuse Rule**: Enforces that no two consecutive lines end with `"တာ"`. Alternates with natural finite endings (`တယ် / နေတယ် / ခဲ့တယ် / မယ် / ပါ`).
6. **1-Click Copy & Download**: Mandates outputting complete subtitles inside a ```` ```srt ```` code block so you can copy the full file with 1 click.
7. **Automated Linter (`validate_burmese_subtitles`)**: Inspects translated lines for rule compliance and line-ratio integrity.

---

## 🚀 How to Connect in Google Gemini

1. Open [Google Gemini](https://gemini.google.com).
2. Go to **Settings** $\rightarrow$ **Connected Apps** $\rightarrow$ **Custom apps** $\rightarrow$ **Add custom app**.
3. In **MCP Server URL**, enter:
   ```text
   https://burmese-srt-mcp.vercel.app/api/mcp
   ```
4. Leave **"Additional settings" completely blank**.
5. Click **Next** / **Connect**.

---

## 💡 How to Use

In Gemini Chat, simply upload or paste an SRT/ASS subtitle file:

> *"@Burmese Subtitle Translator Mcp translate this subtitle"*

Gemini will automatically invoke the MCP rules, ask for any name/relationship preferences if needed, and deliver the translated Burmese subtitle inside a copyable ```` ```srt ```` code block!

---

## 🛠️ Deploy Your Own Instance (Vercel)

1. Clone this repository:
   ```bash
   git clone https://github.com/your-username/gemini-mcp.git
   cd gemini-mcp
   npm install
   ```
2. Deploy to Vercel:
   ```bash
   vercel
   ```
   *(No environment variables or databases required!)*

---

## 📜 License

MIT License. Open source and free to use.
