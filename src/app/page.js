"use client";

import { useState, useRef, useEffect } from "react";

// ── Shared small components ──
function Spinner({ size = 20 }) {
  return <div className="spinner" style={{ width: size, height: size, display: "inline-block" }} />;
}

function Pulse() {
  return (
    <span
      style={{
        display: "inline-block", width: 8, height: 8, borderRadius: "50%",
        background: "var(--accent)", animation: "pulse 1.2s ease-in-out infinite",
        marginRight: 8,
      }}
    />
  );
}

function Tag({ children, variant = "accent" }) {
  return <span className={`tag tag-${variant}`}>{children}</span>;
}

// ── Constants ──
const CATEGORIES = [
  "T-Shirts & Basics", "Hoodies & Sweats", "Activewear", "Denim",
  "Outerwear", "Streetwear", "Cut & Sew", "Accessories", "Packaging", "Other",
];
const QUANTITIES = [
  "50-100 units", "100-300 units", "300-500 units",
  "500-1,000 units", "1,000-5,000 units", "5,000+ units",
];

// ── Main App ──
export default function Home() {
  const [step, setStep] = useState("input"); // input | searching | results
  const [specs, setSpecs] = useState("");
  const [brandName, setBrandName] = useState("");
  const [category, setCategory] = useState("");
  const [quantity, setQuantity] = useState("");
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [searchLogs, setSearchLogs] = useState([]);

  // Per-supplier state
  const [expandedId, setExpandedId] = useState(null);
  const [contacts, setContacts] = useState({}); // { idx: { loading, data, error } }
  const [outreach, setOutreach] = useState({}); // { idx: { loading, data, error } }
  const [copiedId, setCopiedId] = useState(null);

  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [searchLogs]);

  // ── API Calls ──
  const handleSearch = async () => {
    if (!specs.trim()) return;
    setStep("searching");
    setError(null);
    setSearchLogs([]);
    setResults(null);
    setContacts({});
    setOutreach({});
    setExpandedId(null);

    const logs = [
      { msg: "Initializing search agent...", delay: 0 },
      { msg: `Parsing: "${specs.slice(0, 80)}${specs.length > 80 ? "..." : ""}"`, delay: 600 },
      { msg: "Querying supplier databases via web search...", delay: 1400 },
      { msg: "Scanning manufacturer directories...", delay: 3500 },
      { msg: "Cross-referencing pricing & MOQ data...", delay: 6000 },
      { msg: "Compiling results...", delay: 8500 },
    ];
    logs.forEach(({ msg, delay }) => {
      setTimeout(() => setSearchLogs((p) => [...p, msg]), delay);
    });

    try {
      const res = await fetch("/api/search-suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ specs, category, quantity }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResults(data);
      setSearchLogs((p) => [...p, `✓ Found ${data.suppliers?.length || 0} suppliers`]);
      setTimeout(() => setStep("results"), 500);
    } catch (e) {
      setError(e.message);
      setSearchLogs((p) => [...p, `✗ Error: ${e.message}`]);
    }
  };

  const findContacts = async (supplier, idx) => {
    if (!supplier.website) return;
    setContacts((p) => ({ ...p, [idx]: { loading: true } }));
    try {
      const res = await fetch("/api/find-contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: supplier.website }),
      });
      const data = await res.json();
      setContacts((p) => ({ ...p, [idx]: { loading: false, data } }));
    } catch (e) {
      setContacts((p) => ({ ...p, [idx]: { loading: false, error: e.message } }));
    }
  };

  const generateOutreach = async (supplier, idx, contactName, contactPosition) => {
    setOutreach((p) => ({ ...p, [idx]: { loading: true } }));
    try {
      const fullSpecs = [specs, category && `Category: ${category}`, quantity && `Quantity: ${quantity}`]
        .filter(Boolean)
        .join(". ");
      const res = await fetch("/api/generate-outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplier, specs: fullSpecs, brandName, contactName, contactPosition }),
      });
      const data = await res.json();
      setOutreach((p) => ({ ...p, [idx]: { loading: false, data } }));
    } catch (e) {
      setOutreach((p) => ({ ...p, [idx]: { loading: false, error: e.message } }));
    }
  };

  const copyToClipboard = (idx, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(idx);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openMailto = (email, subject, body) => {
    const mailto = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailto, "_blank");
  };

  // ── INPUT VIEW ──
  if (step === "input") {
    return (
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "60px 24px" }}>
        {/* Header */}
        <div style={{ marginBottom: 48 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 32 }}>
            <div
              style={{
                width: 36, height: 36, background: "var(--accent)", borderRadius: 8,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "var(--accent-text)", fontSize: 18, fontWeight: 800,
              }}
            >
              S
            </div>
            <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.5 }}>SourceFlow</span>
            <Tag>LIVE</Tag>
          </div>
          <h1 style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.12, margin: "0 0 12px", letterSpacing: -1.2 }}>
            Find real suppliers.
            <br />
            <span style={{ color: "var(--accent)" }}>Get their emails.</span>
            <br />
            <span style={{ color: "var(--text-muted)", fontSize: 32 }}>Send outreach.</span>
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-muted)", lineHeight: 1.65 }}>
            Describe your product → AI searches for real manufacturers → Hunter.io pulls contact emails → AI drafts outreach you can send in one click.
          </p>
        </div>

        {/* Form */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div>
            <label>Your Brand Name</label>
            <input
              placeholder="e.g. Midnight Athletics"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
            />
          </div>

          <div>
            <label>What do you need manufactured? *</label>
            <textarea
              style={{ height: 110 }}
              placeholder="Be specific — e.g. 'Heavyweight 400gsm french terry hoodies, oversized fit, embroidered logo on chest, 6 colorways, OEKO-TEX certified fabric'"
              value={specs}
              onChange={(e) => setSpecs(e.target.value)}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Select</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Quantity</label>
              <select value={quantity} onChange={(e) => setQuantity(e.target.value)}>
                <option value="">Select</option>
                {QUANTITIES.map((q) => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            className="btn btn-primary"
            style={{ marginTop: 8, width: "100%", padding: 16, fontSize: 15 }}
            onClick={handleSearch}
            disabled={!specs.trim()}
          >
            Search for Suppliers →
          </button>

          <p style={{ fontSize: 12, color: "var(--text-dim)", textAlign: "center" }}>
            Uses live web search + Hunter.io to find real manufacturers and their emails. Results in ~20-40 seconds.
          </p>
        </div>
      </div>
    );
  }

  // ── SEARCHING VIEW ──
  if (step === "searching") {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div style={{ maxWidth: 520, width: "100%", padding: "40px 24px" }}>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <Spinner size={32} />
            <h2 style={{ fontSize: 22, fontWeight: 700, margin: "20px 0 8px" }}>
              Searching the web for suppliers
            </h2>
            <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
              Running live web searches — this takes 20-40 seconds.
            </p>
          </div>

          {/* Terminal log */}
          <div
            ref={logRef}
            style={{
              background: "var(--surface)", borderRadius: 10, border: "1px solid var(--border)",
              padding: 20, maxHeight: 300, overflowY: "auto", fontFamily: "var(--font-mono)", fontSize: 13,
            }}
          >
            <div style={{ color: "var(--text-dim)", marginBottom: 12, fontSize: 11 }}>
              sourceflow agent v0.1
            </div>
            {searchLogs.map((log, i) => (
              <div
                key={i}
                style={{
                  padding: "6px 0",
                  color: log.startsWith("✓") ? "var(--green)" : log.startsWith("✗") ? "var(--red)" : "var(--text-muted)",
                  display: "flex", alignItems: "center",
                }}
              >
                {i === searchLogs.length - 1 && !log.startsWith("✓") && !log.startsWith("✗") && <Pulse />}
                <span>{log}</span>
              </div>
            ))}
          </div>

          {error && (
            <div
              style={{
                marginTop: 20, padding: 16, background: "rgba(255,107,107,0.1)",
                borderRadius: 8, border: "1px solid rgba(255,107,107,0.2)",
                color: "var(--red)", fontSize: 13,
              }}
            >
              {error}
              <div style={{ marginTop: 12 }}>
                <button className="btn btn-secondary" style={{ fontSize: 12, padding: "8px 20px" }} onClick={() => setStep("input")}>
                  ← Try Again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── RESULTS VIEW ──
  if (step === "results" && results) {
    const suppliers = results.suppliers || [];
    return (
      <div>
        {/* Sticky header */}
        <div
          style={{
            padding: "14px 28px", borderBottom: "1px solid var(--border)",
            display: "flex", justifyContent: "space-between", alignItems: "center",
            position: "sticky", top: 0, background: "var(--bg)", zIndex: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 30, height: 30, background: "var(--accent)", borderRadius: 6,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "var(--accent-text)", fontSize: 15, fontWeight: 800,
              }}
            >S</div>
            <span style={{ fontSize: 17, fontWeight: 700 }}>SourceFlow</span>
          </div>
          <button
            className="btn btn-secondary"
            style={{ padding: "8px 20px", fontSize: 12 }}
            onClick={() => { setStep("input"); setResults(null); setContacts({}); setOutreach({}); setExpandedId(null); }}
          >
            ← New Search
          </button>
        </div>

        <div style={{ maxWidth: 900, margin: "0 auto", padding: "36px 24px" }}>
          {/* Header */}
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: 28, fontWeight: 800, margin: "0 0 6px", letterSpacing: -0.5 }}>
              <span style={{ color: "var(--accent)" }}>{suppliers.length}</span> suppliers found
            </h2>
            <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
              Live results · Click a supplier to find contacts and generate outreach
            </p>
          </div>

          {/* Market insights */}
          {results.market_insights && (
            <div
              style={{
                background: "var(--accent-dim)", borderRadius: 10, padding: "18px 22px",
                marginBottom: 28, border: "1px solid rgba(200,251,88,0.15)",
              }}
            >
              <div
                style={{
                  fontSize: 11, fontWeight: 700, color: "var(--accent)",
                  textTransform: "uppercase", letterSpacing: 1, marginBottom: 8,
                }}
              >
                Market Intel
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.65, margin: 0 }}>
                {results.market_insights}
              </p>
            </div>
          )}

          {/* Supplier cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {suppliers.map((s, i) => {
              const isExpanded = expandedId === i;
              const contact = contacts[i];
              const email = outreach[i];

              return (
                <div key={i} className={`card ${isExpanded ? "card-expanded" : ""}`}>
                  {/* Card header */}
                  <div
                    style={{ padding: "22px 24px", cursor: "pointer" }}
                    onClick={() => {
                      setExpandedId(isExpanded ? null : i);
                      // Auto-fetch contacts on expand
                      if (!isExpanded && !contacts[i] && s.website) {
                        findContacts(s, i);
                      }
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                          <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>{s.name}</h3>
                          <span style={{ fontSize: 12, color: "var(--text-dim)" }}>·</span>
                          <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{s.location}</span>
                        </div>
                        <p style={{ fontSize: 13, color: "var(--text-muted)", margin: 0, lineHeight: 1.5 }}>
                          {s.description}
                        </p>
                      </div>
                      <span
                        style={{
                          fontSize: 18, color: "var(--text-dim)", flexShrink: 0, marginLeft: 16,
                          transform: isExpanded ? "rotate(180deg)" : "none", transition: "transform 0.2s",
                        }}
                      >
                        ▾
                      </span>
                    </div>

                    {/* Quick stats */}
                    <div style={{ display: "flex", gap: 24, marginTop: 14, flexWrap: "wrap" }}>
                      {s.estimated_price && (
                        <div>
                          <div style={{ fontSize: 10, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 3 }}>Price</div>
                          <div style={{ fontSize: 14, fontWeight: 600, color: "var(--accent)" }}>{s.estimated_price}</div>
                        </div>
                      )}
                      {s.estimated_moq && (
                        <div>
                          <div style={{ fontSize: 10, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 3 }}>MOQ</div>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{s.estimated_moq}</div>
                        </div>
                      )}
                      {s.lead_time && (
                        <div>
                          <div style={{ fontSize: 10, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 3 }}>Lead Time</div>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{s.lead_time}</div>
                        </div>
                      )}
                    </div>

                    {s.specialties?.length > 0 && (
                      <div style={{ marginTop: 12 }}>
                        {s.specialties.map((sp, j) => <Tag key={j}>{sp}</Tag>)}
                      </div>
                    )}
                  </div>

                  {/* ── Expanded panel ── */}
                  {isExpanded && (
                    <div style={{ borderTop: "1px solid var(--border)", padding: "20px 24px" }} className="fade-in">
                      {/* Website & source */}
                      <div style={{ display: "flex", gap: 24, marginBottom: 20, flexWrap: "wrap" }}>
                        {s.website && (
                          <div>
                            <div style={{ fontSize: 10, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>Website</div>
                            <a
                              href={s.website.startsWith("http") ? s.website : `https://${s.website}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ fontSize: 13, color: "var(--accent)", textDecoration: "none", wordBreak: "break-all" }}
                            >
                              {s.website.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗
                            </a>
                          </div>
                        )}
                        {s.contact_method && (
                          <div>
                            <div style={{ fontSize: 10, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>Contact Method</div>
                            <div style={{ fontSize: 13 }}>{s.contact_method}</div>
                          </div>
                        )}
                      </div>

                      {/* ── Contacts from Hunter.io ── */}
                      <div
                        style={{
                          background: "var(--surface)", borderRadius: 10, padding: 20,
                          border: "1px solid var(--border)", marginBottom: 16,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontSize: 14 }}>📧</span>
                            <span style={{ fontSize: 13, fontWeight: 600 }}>Contact Emails</span>
                            <span style={{ fontSize: 11, color: "var(--text-dim)" }}>via Hunter.io</span>
                          </div>
                          {contact?.data && !contact.loading && (
                            <button
                              className="btn btn-secondary"
                              style={{ padding: "6px 14px", fontSize: 11 }}
                              onClick={() => findContacts(s, i)}
                            >
                              Refresh
                            </button>
                          )}
                        </div>

                        {contact?.loading && (
                          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 0", color: "var(--text-muted)", fontSize: 13 }}>
                            <Spinner size={16} /> Searching for email contacts...
                          </div>
                        )}

                        {contact?.data?.fallback && (
                          <div style={{ fontSize: 13, color: "var(--text-muted)", padding: "8px 0", lineHeight: 1.6 }}>
                            ⚠️ {contact.data.message}
                          </div>
                        )}

                        {contact?.data?.emails?.length > 0 && (
                          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {contact.data.emails.map((e, j) => (
                              <div
                                key={j}
                                style={{
                                  display: "flex", alignItems: "center", justifyContent: "space-between",
                                  background: "var(--bg)", borderRadius: 8, padding: "12px 16px",
                                  border: "1px solid var(--border)",
                                }}
                              >
                                <div>
                                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                                    {e.firstName && e.lastName ? `${e.firstName} ${e.lastName}` : e.email}
                                  </div>
                                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                                    {e.email}
                                    {e.position && <span> · {e.position}</span>}
                                  </div>
                                  <div style={{ marginTop: 4 }}>
                                    {e.type === "personal" && <Tag variant="green">Personal</Tag>}
                                    {e.type === "generic" && <Tag>Generic</Tag>}
                                    {e.verified && <Tag variant="green">Verified</Tag>}
                                    {e.confidence && <Tag>Confidence: {e.confidence}%</Tag>}
                                  </div>
                                </div>
                                <button
                                  className="btn btn-primary"
                                  style={{ padding: "8px 16px", fontSize: 12, flexShrink: 0 }}
                                  onClick={() => generateOutreach(s, i, e.firstName ? `${e.firstName} ${e.lastName}` : null, e.position)}
                                >
                                  Draft Email
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {contact?.data && !contact.data.fallback && contact.data.emails?.length === 0 && (
                          <div style={{ fontSize: 13, color: "var(--text-muted)", padding: "8px 0" }}>
                            No emails found for this domain. Try reaching out via their website contact form.
                          </div>
                        )}

                        {!contact && (
                          <button
                            className="btn btn-primary"
                            style={{ padding: "10px 22px", fontSize: 13 }}
                            onClick={() => findContacts(s, i)}
                          >
                            Find Email Contacts
                          </button>
                        )}
                      </div>

                      {/* ── Generated Outreach ── */}
                      {(email?.loading || email?.data) && (
                        <div
                          style={{
                            background: "var(--surface)", borderRadius: 10, padding: 20,
                            border: "1px solid var(--border)",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                            <div
                              style={{
                                width: 22, height: 22, borderRadius: 5, background: "var(--accent)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                color: "var(--accent-text)", fontSize: 10, fontWeight: 800,
                              }}
                            >
                              AI
                            </div>
                            <span style={{ fontSize: 13, fontWeight: 600 }}>Generated Outreach</span>
                          </div>

                          {email.loading && (
                            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 0", color: "var(--text-muted)", fontSize: 13 }}>
                              <Spinner size={16} /> Drafting personalized email...
                            </div>
                          )}

                          {email.data && (
                            <>
                              {email.data.subject && (
                                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
                                  <strong>Subject:</strong> {email.data.subject}
                                </div>
                              )}
                              <div
                                style={{
                                  background: "var(--bg)", borderRadius: 8, padding: 18,
                                  fontSize: 13, lineHeight: 1.7, whiteSpace: "pre-wrap",
                                  border: "1px solid var(--border)",
                                }}
                              >
                                {email.data.body}
                              </div>
                              <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
                                <button
                                  className="btn btn-primary"
                                  style={{ padding: "10px 22px", fontSize: 12 }}
                                  onClick={() => copyToClipboard(i, `Subject: ${email.data.subject}\n\n${email.data.body}`)}
                                >
                                  {copiedId === i ? "✓ Copied!" : "Copy Email"}
                                </button>
                                {/* Open in mail client */}
                                {contact?.data?.emails?.[0]?.email && (
                                  <button
                                    className="btn btn-secondary"
                                    style={{ padding: "10px 22px", fontSize: 12 }}
                                    onClick={() => openMailto(contact.data.emails[0].email, email.data.subject, email.data.body)}
                                  >
                                    Open in Mail ↗
                                  </button>
                                )}
                                <button
                                  className="btn btn-secondary"
                                  style={{ padding: "10px 22px", fontSize: 12 }}
                                  onClick={() => generateOutreach(s, i)}
                                >
                                  Regenerate
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {/* Quick generate if no contacts loaded yet */}
                      {!email && !contact?.data?.emails?.length && (
                        <button
                          className="btn btn-secondary"
                          style={{ padding: "10px 22px", fontSize: 13, width: "100%" }}
                          onClick={() => generateOutreach(s, i)}
                        >
                          Generate Outreach Email (Generic)
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
