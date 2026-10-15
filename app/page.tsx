export default function HomePage() {
  return (
    <main style={{ maxWidth: "880px", margin: "40px auto", padding: "0 20px" }}>
      {/* Header */}
      <header style={{ borderBottom: "1px solid #334155", paddingBottom: "24px", marginBottom: "32px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px", flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: "2rem", color: "#38bdf8" }}>
            Burmese Subtitle Translator MCP
          </h1>
          <span
            style={{
              backgroundColor: "#065f46",
              color: "#34d399",
              padding: "4px 12px",
              borderRadius: "9999px",
              fontSize: "0.85rem",
              fontWeight: 700,
            }}
          >
            ● Free &amp; Open Source
          </span>
        </div>
        <p style={{ margin: 0, color: "#94a3b8", fontSize: "1.1rem" }}>
          High-Quality Spoken Burmese (ပြောစကား) Subtitle &amp; Dialogue Translation Engine for Google Gemini Chat.
        </p>
      </header>

      {/* Connection Endpoint Box */}
      <section
        style={{
          backgroundColor: "#1e293b",
          padding: "24px",
          borderRadius: "12px",
          border: "1px solid #0284c7",
          marginBottom: "32px",
        }}
      >
        <h2 style={{ marginTop: 0, color: "#f8fafc", fontSize: "1.3rem" }}>
          📡 Connect to Gemini Chat (Zero Config)
        </h2>
        <p style={{ color: "#94a3b8", fontSize: "0.95rem" }}>
          Enter this URL into the <strong>MCP Server URL</strong> field in Gemini:
        </p>
        <code
          style={{
            display: "block",
            backgroundColor: "#0f172a",
            padding: "14px 18px",
            borderRadius: "8px",
            color: "#38bdf8",
            fontSize: "1.05rem",
            wordBreak: "break-all",
            fontFamily: "monospace",
            marginBottom: "16px",
          }}
        >
          https://burmese-srt-mcp.vercel.app/api/mcp
        </code>
        <div
          style={{
            backgroundColor: "#0f172a",
            padding: "14px",
            borderRadius: "8px",
            fontSize: "0.9rem",
            color: "#cbd5e1",
            lineHeight: "1.6",
          }}
        >
          <strong style={{ color: "#34d399" }}>✨ 1-Click Free Connection:</strong>
          <br />
          No Client ID or Client Secret required! In Gemini's modal, simply paste the URL above, leave
          <em> "Additional settings"</em> completely empty, and click <strong>Next</strong>.
        </div>
      </section>

      {/* New Series & Translation Capabilities */}
      <section
        style={{
          backgroundColor: "#1e293b",
          padding: "24px",
          borderRadius: "12px",
          border: "1px solid #334155",
          marginBottom: "32px",
        }}
      >
        <h2 style={{ marginTop: 0, color: "#f8fafc", fontSize: "1.3rem" }}>
          🎬 Features &amp; Capabilities
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "8px" }}>
            <h3 style={{ margin: "0 0 8px 0", color: "#38bdf8", fontSize: "1rem" }}>
              📺 Series Continuity Memory
            </h3>
            <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.85rem", lineHeight: "1.6" }}>
              Maintains character names, family relationships, and speaker pronouns (ငါ/မင်း, ကျွန်တော်/ခင်ဗျား)
              consistently across episodes in the same chat.
            </p>
          </div>

          <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "8px" }}>
            <h3 style={{ margin: "0 0 8px 0", color: "#38bdf8", fontSize: "1rem" }}>
              ❓ Pre-Translation Check
            </h3>
            <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.85rem", lineHeight: "1.6" }}>
              Pauses and asks user whether character names should remain in English (e.g. John, Sarah) or be
              transliterated into Burmese (ဂျွန်, ဆာရာ).
            </p>
          </div>

          <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "8px" }}>
            <h3 style={{ margin: "0 0 8px 0", color: "#38bdf8", fontSize: "1rem" }}>
              🎭 Natural Spoken Burmese (ပြောစကား)
            </h3>
            <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.85rem", lineHeight: "1.6" }}>
              No stiff bookish wording (ထောက်ထောက်ကြီး မဖြစ်စေရ). Translates meaning and emotion with uncensored adult
              slang and natural dialogue flow.
            </p>
          </div>

          <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "8px" }}>
            <h3 style={{ margin: "0 0 8px 0", color: "#38bdf8", fontSize: "1rem" }}>
              🚫 Strict Anti-"တာ" Overuse
            </h3>
            <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.85rem", lineHeight: "1.6" }}>
              Hard rule enforcing that no two consecutive lines end with "တာ". Alternates with natural finite endings
              (တယ်, နေတယ်, ခဲ့တယ်, မယ်, ပါ).
            </p>
          </div>
        </div>
      </section>

      {/* Available Tools */}
      <section
        style={{
          backgroundColor: "#1e293b",
          padding: "24px",
          borderRadius: "12px",
          border: "1px solid #334155",
          marginBottom: "32px",
        }}
      >
        <h2 style={{ marginTop: 0, color: "#f8fafc", fontSize: "1.3rem" }}>
          🛠️ Registered MCP Tools
        </h2>
        <ul style={{ paddingLeft: "20px", color: "#cbd5e1", lineHeight: "1.8", margin: 0 }}>
          <li>
            <strong style={{ color: "#38bdf8" }}>get_burmese_translation_rules:</strong> Returns professional subtitle
            rules, pronoun tables, and mandatory code block formatting instructions.
          </li>
          <li>
            <strong style={{ color: "#38bdf8" }}>validate_burmese_subtitles:</strong> Lints translated lines for
            consecutive "တာ" endings, 1:1 line ratio, and foreign character detection.
          </li>
          <li>
            <strong style={{ color: "#38bdf8" }}>parse_srt_dialogue:</strong> Splits raw SRT files into clean numbered
            dialogue blocks.
          </li>
          <li>
            <strong style={{ color: "#38bdf8" }}>rebuild_translated_srt:</strong> Reassembles translated dialogue back into
            a valid SRT subtitle file.
          </li>
        </ul>
      </section>
    </main>
  );
}
