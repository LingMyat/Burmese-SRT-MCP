"use client";

import { useState, useEffect } from "react";

interface UserRecord {
  id: string;
  name: string;
  client_id: string;
  expires_at: string;
  is_active: boolean;
  isExpired: boolean;
  created_at: string;
}

export default function HomePage() {
  const [dbStatus, setDbStatus] = useState<any>(null);
  const [loadingDb, setLoadingDb] = useState(false);

  // Test credentials state
  const [testClientId, setTestClientId] = useState("");
  const [testClientSecret, setTestClientSecret] = useState("");
  const [testResult, setTestResult] = useState<any>(null);
  const [testingAuth, setTestingAuth] = useState(false);

  // Quick user creator state
  const [newName, setNewName] = useState("User #1");
  const [newDays, setNewDays] = useState(30);
  const [newSecret, setNewSecret] = useState("my_secret_key_123");
  const [createResult, setCreateResult] = useState<any>(null);
  const [creatingUser, setCreatingUser] = useState(false);

  async function checkDb() {
    setLoadingDb(true);
    try {
      const res = await fetch("/api/test-db");
      const data = await res.json();
      setDbStatus(data);
    } catch (err: any) {
      setDbStatus({ status: "error", message: err?.message || "Failed to contact /api/test-db" });
    } finally {
      setLoadingDb(false);
    }
  }

  async function verifyCredentials(e: React.FormEvent) {
    e.preventDefault();
    setTestingAuth(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/test-db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: testClientId.trim(),
          client_secret: testClientSecret.trim(),
        }),
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err: any) {
      setTestResult({ valid: false, message: err?.message || "Test request failed" });
    } finally {
      setTestingAuth(false);
    }
  }

  async function createUserDirectly(e: React.FormEvent) {
    e.preventDefault();
    setCreatingUser(true);
    setCreateResult(null);
    try {
      const res = await fetch("/api/test-db/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          days: newDays,
          secret: newSecret.trim(),
        }),
      });
      const data = await res.json();
      setCreateResult(data);
      checkDb(); // Refresh user list
    } catch (err: any) {
      setCreateResult({ success: false, message: err?.message || "Failed to create user" });
    } finally {
      setCreatingUser(false);
    }
  }

  useEffect(() => {
    checkDb();
  }, []);

  return (
    <main style={{ maxWidth: "960px", margin: "40px auto", padding: "0 20px" }}>
      {/* Header */}
      <header style={{ borderBottom: "1px solid #334155", paddingBottom: "20px", marginBottom: "32px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "2rem", color: "#38bdf8" }}>
              Burmese Subtitle Translator MCP Server
            </h1>
            <p style={{ margin: "6px 0 0 0", color: "#94a3b8" }}>
              Live Diagnostics, Supabase Connection Tester, and Gemini MCP Integration
            </p>
          </div>
          <button
            onClick={checkDb}
            disabled={loadingDb}
            style={{
              backgroundColor: "#0284c7",
              color: "#fff",
              border: "none",
              padding: "10px 18px",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            {loadingDb ? "Checking..." : "🔄 Refresh DB Status"}
          </button>
        </div>
      </header>

      {/* SECTION 1: DATABASE STATUS */}
      <section
        style={{
          backgroundColor: "#1e293b",
          padding: "24px",
          borderRadius: "12px",
          border: `1px solid ${dbStatus?.status === "success" ? "#059669" : dbStatus?.status === "error" ? "#dc2626" : "#334155"}`,
          marginBottom: "28px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
          <h2 style={{ margin: 0, fontSize: "1.3rem", color: "#f8fafc" }}>
            🔍 Database &amp; Environment Diagnostics
          </h2>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <span
              style={{
                backgroundColor: dbStatus?.authMode === "free" ? "#0369a1" : "#312e81",
                color: dbStatus?.authMode === "free" ? "#7dd3fc" : "#a5b4fc",
                padding: "4px 12px",
                borderRadius: "9999px",
                fontSize: "0.85rem",
                fontWeight: 700,
              }}
            >
              {dbStatus?.authMode === "free" ? "🔓 Free Access Mode (No Auth)" : "🔒 OAuth Protected Mode"}
            </span>
            {dbStatus && (
              <span
                style={{
                  backgroundColor: dbStatus.status === "success" ? "#065f46" : "#7f1d1d",
                  color: dbStatus.status === "success" ? "#34d399" : "#f87171",
                  padding: "4px 12px",
                  borderRadius: "9999px",
                  fontSize: "0.85rem",
                  fontWeight: 700,
                }}
              >
                {dbStatus.status === "success" ? "CONNECTED TO SUPABASE" : "CONNECTION ERROR"}
              </span>
            )}
          </div>
        </div>

        {dbStatus ? (
          <div>
            <p style={{ margin: "0 0 12px 0", color: dbStatus.status === "success" ? "#34d399" : "#fca5a5" }}>
              {dbStatus.message}
            </p>
            {dbStatus.hint && (
              <p style={{ backgroundColor: "#0f172a", padding: "10px", borderRadius: "6px", color: "#fbbf24" }}>
                💡 <strong>Hint:</strong> {dbStatus.hint}
              </p>
            )}
            {dbStatus.details && (
              <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", fontSize: "0.9rem" }}>
                {Object.entries(dbStatus.details).map(([key, val]) => (
                  <div key={key} style={{ backgroundColor: "#0f172a", padding: "8px 14px", borderRadius: "6px" }}>
                    <span style={{ color: "#94a3b8" }}>{key}: </span>
                    <strong>{String(val)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p style={{ color: "#94a3b8" }}>Connecting to database...</p>
        )}
      </section>

      {/* SECTION 2: TEST CREDENTIALS (WHAT GEMINI USES) */}
      <section
        style={{
          backgroundColor: "#1e293b",
          padding: "24px",
          borderRadius: "12px",
          border: "1px solid #334155",
          marginBottom: "28px",
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: "1.3rem", color: "#f8fafc" }}>
          🔑 Test Your Client ID &amp; Secret (Verify Before Gemini)
        </h2>
        <p style={{ color: "#94a3b8", fontSize: "0.95rem" }}>
          Test the exact Client ID and Secret you are entering into Gemini. This verifies if the secret matches the database hash and if the license is unexpired.
        </p>

        <form onSubmit={verifyCredentials} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: "12px", alignItems: "end" }}>
          <div>
            <label style={{ display: "block", marginBottom: "6px", color: "#cbd5e1", fontSize: "0.85rem" }}>
              Client ID:
            </label>
            <input
              type="text"
              required
              placeholder="e.g. burmese_usr_001"
              value={testClientId}
              onChange={(e) => setTestClientId(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                backgroundColor: "#0f172a",
                border: "1px solid #475569",
                color: "#fff",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "6px", color: "#cbd5e1", fontSize: "0.85rem" }}>
              Client Secret:
            </label>
            <input
              type="password"
              required
              placeholder="e.g. my_secret_key_123"
              value={testClientSecret}
              onChange={(e) => setTestClientSecret(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                backgroundColor: "#0f172a",
                border: "1px solid #475569",
                color: "#fff",
                boxSizing: "border-box",
              }}
            />
          </div>
          <button
            type="submit"
            disabled={testingAuth}
            style={{
              backgroundColor: "#2563eb",
              color: "#fff",
              padding: "10px 20px",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              fontWeight: 600,
              height: "40px",
            }}
          >
            {testingAuth ? "Testing..." : "Verify Secret"}
          </button>
        </form>

        {testResult && (
          <div
            style={{
              marginTop: "16px",
              padding: "14px",
              borderRadius: "8px",
              backgroundColor: testResult.valid ? "#064e3b" : "#450a0a",
              border: `1px solid ${testResult.valid ? "#059669" : "#dc2626"}`,
            }}
          >
            <h4 style={{ margin: "0 0 6px 0", color: testResult.valid ? "#34d399" : "#f87171" }}>
              {testResult.message}
            </h4>
            {testResult.user && (
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#cbd5e1" }}>
                Name: <strong>{testResult.user.name}</strong> | Expires: <strong>{new Date(testResult.user.expires_at).toLocaleDateString()}</strong>
              </p>
            )}
          </div>
        )}
      </section>

      {/* SECTION 3: EXISTING USERS IN SUPABASE */}
      <section
        style={{
          backgroundColor: "#1e293b",
          padding: "24px",
          borderRadius: "12px",
          border: "1px solid #334155",
          marginBottom: "28px",
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: "1.3rem", color: "#f8fafc" }}>
          👥 Users Currently in Supabase ({dbStatus?.users?.length ?? 0})
        </h2>

        {dbStatus?.users && dbStatus.users.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.9rem" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #334155", color: "#94a3b8" }}>
                  <th style={{ padding: "10px 8px" }}>Name</th>
                  <th style={{ padding: "10px 8px" }}>Client ID (Copy into Gemini)</th>
                  <th style={{ padding: "10px 8px" }}>Expires At</th>
                  <th style={{ padding: "10px 8px" }}>Status</th>
                  <th style={{ padding: "10px 8px" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {dbStatus.users.map((u: UserRecord) => (
                  <tr key={u.id} style={{ borderBottom: "1px solid #1e293b" }}>
                    <td style={{ padding: "12px 8px", fontWeight: 600 }}>{u.name}</td>
                    <td style={{ padding: "12px 8px" }}>
                      <code style={{ backgroundColor: "#0f172a", padding: "4px 8px", borderRadius: "4px", color: "#38bdf8" }}>
                        {u.client_id}
                      </code>
                    </td>
                    <td style={{ padding: "12px 8px", color: u.isExpired ? "#ef4444" : "#cbd5e1" }}>
                      {new Date(u.expires_at).toISOString().split("T")[0]}
                    </td>
                    <td style={{ padding: "12px 8px" }}>
                      <span
                        style={{
                          backgroundColor: u.isExpired ? "#7f1d1d" : u.is_active ? "#065f46" : "#451a03",
                          color: u.isExpired ? "#fca5a5" : u.is_active ? "#34d399" : "#fdba74",
                          padding: "3px 8px",
                          borderRadius: "9999px",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                        }}
                      >
                        {u.isExpired ? "EXPIRED" : u.is_active ? "ACTIVE" : "SUSPENDED"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 8px" }}>
                      <button
                        onClick={() => {
                          setTestClientId(u.client_id);
                          window.scrollTo({ top: 300, behavior: "smooth" });
                        }}
                        style={{
                          backgroundColor: "#334155",
                          color: "#cbd5e1",
                          border: "none",
                          padding: "4px 10px",
                          borderRadius: "4px",
                          cursor: "pointer",
                          fontSize: "0.8rem",
                        }}
                      >
                        Test This User
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: "#94a3b8" }}>
            No users found in database yet. Use the form below or SQL editor to create one.
          </p>
        )}
      </section>

      {/* SECTION 4: QUICK CREATE USER FROM UI */}
      <section
        style={{
          backgroundColor: "#1e293b",
          padding: "24px",
          borderRadius: "12px",
          border: "1px solid #334155",
          marginBottom: "28px",
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: "1.3rem", color: "#f8fafc" }}>
          ➕ 1-Click Create User License (Direct to Supabase)
        </h2>
        <form onSubmit={createUserDirectly} style={{ display: "grid", gridTemplateColumns: "1fr 120px 1fr auto", gap: "12px", alignItems: "end" }}>
          <div>
            <label style={{ display: "block", marginBottom: "6px", color: "#cbd5e1", fontSize: "0.85rem" }}>
              Name / Label:
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                backgroundColor: "#0f172a",
                border: "1px solid #475569",
                color: "#fff",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "6px", color: "#cbd5e1", fontSize: "0.85rem" }}>
              Valid Days:
            </label>
            <input
              type="number"
              required
              min={1}
              value={newDays}
              onChange={(e) => setNewDays(parseInt(e.target.value, 10) || 30)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                backgroundColor: "#0f172a",
                border: "1px solid #475569",
                color: "#fff",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "6px", color: "#cbd5e1", fontSize: "0.85rem" }}>
              Secret Password to Give User:
            </label>
            <input
              type="text"
              required
              value={newSecret}
              onChange={(e) => setNewSecret(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                backgroundColor: "#0f172a",
                border: "1px solid #475569",
                color: "#fff",
                boxSizing: "border-box",
              }}
            />
          </div>
          <button
            type="submit"
            disabled={creatingUser}
            style={{
              backgroundColor: "#059669",
              color: "#fff",
              padding: "10px 20px",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              fontWeight: 600,
              height: "40px",
            }}
          >
            {creatingUser ? "Creating..." : "Create User"}
          </button>
        </form>

        {createResult && (
          <div
            style={{
              marginTop: "16px",
              padding: "16px",
              borderRadius: "8px",
              backgroundColor: createResult.success ? "#064e3b" : "#450a0a",
              border: `1px solid ${createResult.success ? "#059669" : "#dc2626"}`,
            }}
          >
            <h4 style={{ margin: "0 0 8px 0", color: createResult.success ? "#34d399" : "#f87171" }}>
              {createResult.message}
            </h4>
            {createResult.user && (
              <div style={{ color: "#f8fafc", fontFamily: "monospace", fontSize: "0.9rem" }}>
                <p style={{ margin: "4px 0" }}>Client ID: <strong>{createResult.user.client_id}</strong></p>
                <p style={{ margin: "4px 0" }}>Client Secret: <strong>{createResult.user.client_secret}</strong></p>
                <p style={{ margin: "4px 0" }}>Expires At: <strong>{createResult.user.expires_at}</strong></p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION 5: GEMINI SETUP REMINDER */}
      <section
        style={{
          backgroundColor: "#0f172a",
          padding: "20px",
          borderRadius: "12px",
          border: "1px solid #334155",
        }}
      >
        <h3 style={{ marginTop: 0, color: "#38bdf8" }}>💡 How to Connect in Gemini:</h3>
        <ol style={{ color: "#cbd5e1", lineHeight: "1.8", margin: 0, paddingLeft: "20px" }}>
          <li>
            Paste <strong>https://burmese-srt-mcp.vercel.app/api/mcp</strong> into <strong>MCP Server URL</strong>.
          </li>
          <li>
            Click <strong>Additional settings (Show more)</strong> to expand it.
          </li>
          <li>
            Paste the <strong>Client ID</strong> and <strong>Client Secret</strong> verified above.
          </li>
          <li>
            Click <strong>Next</strong>. Gemini will link the account and connect!
          </li>
        </ol>
      </section>
    </main>
  );
}
