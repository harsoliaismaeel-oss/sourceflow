export async function POST(req) {
  try {
    const { supplier, specs, brandName, contactName, contactPosition } = await req.json();

    const contactLine = contactName
      ? `Address the email to ${contactName}${contactPosition ? ` (${contactPosition})` : ""}.`
      : `Address it to the ${supplier.name} team.`;

    const prompt = `Write a professional but warm outreach email from "${brandName || "our brand"}" to ${supplier.name} (${supplier.location}).

We are looking to manufacture: ${specs}

${contactLine}

The email should:
- Be concise (under 150 words)
- Reference their specific capabilities: ${supplier.specialties?.join(", ") || supplier.description}
- Ask about MOQ, unit pricing, sample costs, and lead times
- Mention estimated quantity if relevant: ${supplier.estimated_moq || "flexible"}
- Be professional but conversational — not robotic
- End with a clear call to action

Respond with ONLY a JSON object with "subject" and "body" fields. No markdown, no backticks, no preamble.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Anthropic API error:", err);
      return Response.json({ error: "Failed to generate outreach" }, { status: 500 });
    }

    const data = await response.json();
    const text = data.content
      ?.filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n") || "";

    const clean = text.replace(/```json|```/g, "").trim();
    const jsonMatch = clean.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return Response.json(parsed);
    }

    // Fallback: return raw text as body
    return Response.json({ subject: `Manufacturing Inquiry — ${brandName || "Brand"}`, body: text });
  } catch (err) {
    console.error("Generate outreach error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
