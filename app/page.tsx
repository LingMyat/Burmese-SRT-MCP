export default function HomePage() {
  return (
    <main style={{ maxWidth: "900px", margin: "40px auto", padding: "0 20px" }}>
      <header style={{ borderBottom: "1px solid #334155", paddingBottom: "24px", marginBottom: "32px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
          <h1 style={{ margin: 0, fontSize: "2rem", color: "#38bdf8" }}>
            Burmese Subtitle Translator MCP Server
          </h1>
          <span
            style={{
              backgroundColor: "#065f46",
              color: "#34d399",
              padding: "4px 10px",
              borderRadius: "9999px",
              fontSize: "0.85rem",
              fontWeight: 600,
            }}
          >
            ● Active
          </span>
        </div>
        <p style={{ margin: 0, color: "#94a3b8", fontSize: "1.1rem" }}>
          Remote Model Context Protocol (MCP) server for Google Gemini Chat with multi-user OAuth &amp; license expiration.
        </p>
      </header>

      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "32px" }}>
        <div
          style={{
            backgroundColor: "#1e293b",
            padding: "20px",
            borderRadius: "12px",
            border: "1px solid #334155",
          }}
        >
          <h3 style={{ marginTop: 0, color: "#f1f5f9" }}>📡 MCP Server Endpoint</h3>
          <p style={{ color: "#94a3b8", fontSize: "0.95rem" }}>
            Enter this URL into the <strong>MCP Server URL</strong> field in Gemini:
          </p>
          <code
            style={{
              display: "block",
              backgroundColor: "#0f172a",
              padding: "12px",
              borderRadius: "8px",
              color: "#38bdf8",
              wordBreak: "break-all",
              fontFamily: "monospace",
            }}
          >
            /api/mcp
          </code>
        </div>

        <div
          style={{
            backgroundColor: "#1e293b",
            padding: "20px",
            borderRadius: "12px",
            border: "1px solid #334155",
          }}
        >
          <h3 style={{ marginTop: 0, color: "#f1f5f9" }}>🔑 OAuth Token Endpoint</h3>
          <p style={{ color: "#94a3b8", fontSize: "0.95rem" }}>
            Gemini exchanges Client ID &amp; Secret here:
          </p>
          <code
            style={{
              display: "block",
              backgroundColor: "#0f172a",
              padding: "12px",
              borderRadius: "8px",
              color: "#a78bfa",
              wordBreak: "break-all",
              fontFamily: "monospace",
            }}
          >
            /api/oauth/token
          </code>
        </div>
      </section>

      <section
        style={{
          backgroundColor: "#1e293b",
          padding: "24px",
          borderRadius: "12px",
          border: "1px solid #334155",
          marginBottom: "32px",
        }}
      >
        <h2 style={{ marginTop: 0, color: "#f1f5f9" }}>🛠️ Available MCP Tools</h2>
        <ul style={{ paddingLeft: "20px", color: "#cbd5e1", lineHeight: "1.8" }}>
          <li>
            <strong style={{ color: "#38bdf8" }}>get_burmese_translation_rules:</strong> Injects spoken Burmese
            tone guidelines, pronoun consistency, multi-line open clauses (...), and anti-literal rules.
          </li>
          <li>
            <strong style={{ color: "#38bdf8" }}>validate_burmese_subtitles:</strong> Lints translated lines (enforces
            no two consecutive lines ending in <em>"တာ"</em>, checks 1:1 line ratio, warns on foreign characters).
          </li>
          <li>
            <strong style={{ color: "#38bdf8" }}>parse_srt_dialogue:</strong> Splits raw SRT files into clean numbered
            dialogue blocks for translation.
          </li>
          <li>
            <strong style={{ color: "#38bdf8" }}>rebuild_translated_srt:</strong> Reassembles translated dialogue back
            into valid SRT with matching timestamps.
          </li>
        </ul>
      </section>

      <section
        style={{
          backgroundColor: "#1e293b",
          padding: "24px",
          borderRadius: "12px",
          border: "1px solid #334155",
        }}
      >
        <h2 style={{ marginTop: 0, color: "#f1f5f9" }}>🚀 How to Generate User Licenses</h2>
        <p style={{ color: "#94a3b8" }}>
          Run the CLI script to generate a Client ID and Secret with a custom expiration date:
        </p>
        <pre
          style={{
            backgroundColor: "#0f172a",
            padding: "14px",
            borderRadius: "8px",
            color: "#e2e8f0",
            overflowX: "auto",
            fontFamily: "monospace",
          }}
        >
          npm run create-user -- --name "Customer Name" --days 30 --email "user@example.com"
        </pre>
      </section>
    </main>
  );
}
