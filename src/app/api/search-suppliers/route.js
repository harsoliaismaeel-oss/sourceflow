export const maxDuration = 60; // Allow up to 60s for web search

export async function POST(req) {
  try {
    const { specs, category, quantity } = await req.json();

    const fullSpecs = [
      specs,
      category && `Category: ${category}`,
      quantity && `Quantity needed: ${quantity}`,
    ]
      .filter(Boolean)
      .join(". ");

    const prompt = `You are a procurement research assistant. Search the web to find REAL manufacturers and suppliers for this product:

${fullSpecs}

Search for real companies with verifiable websites. Look for manufacturers, contract manufacturers, and suppliers that match these requirements.

Respond ONLY with valid JSON — no markdown, no backticks, no preamble. Use this exact format:
{
  "suppliers": [
    {
      "name": "Real Company Name",
      "location": "City, Country",
      "website": "https://their-actual-website.com",
      "description": "What they specialize in and why they match",
      "estimated_moq": "e.g. 100-500 units",
      "estimated_price": "e.g. $5-$12 per unit",
      "lead_time": "e.g. 2-4 weeks",
      "specialties": ["specialty1", "specialty2"],
      "contact_method": "How to reach them (email, contact form URL, etc)",
      "source_notes": "Where you found this info"
    }
  ],
  "market_insights": "Brief paragraph about the supply landscape for this product type, typical pricing ranges, and what to watch out for"
}

Find 5-8 real suppliers. Make sure the website URLs are real and accurate. Prioritize companies with clear manufacturing capabilities. If exact pricing isn't available, provide reasonable market-based estimates.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 4096,
        messages: [{ role: "user", content: prompt }],
        tools: [{ type: "web_search_20250305", name: "web_search" }],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Anthropic API error:", err);
      return Response.json({ error: "Supplier search failed" }, { status: 500 });
    }

    const data = await response.json();

    // Extract text blocks from the response
    const textBlocks = data.content
      ?.filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n") || "";

    const clean = textBlocks.replace(/```json|```/g, "").trim();
    const jsonMatch = clean.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return Response.json(parsed);
    }

    return Response.json({ error: "Could not parse supplier data" }, { status: 500 });
  } catch (err) {
    console.error("Search suppliers error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
