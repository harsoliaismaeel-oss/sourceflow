export async function POST(req) {
  try {
    const { domain } = await req.json();

    if (!domain) {
      return Response.json({ error: "Domain is required" }, { status: 400 });
    }

    // Clean the domain — strip protocol, www, paths
    const cleanDomain = domain
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .trim();

    if (!process.env.HUNTER_API_KEY) {
      // Fallback: return a helpful message if Hunter isn't configured
      return Response.json({
        domain: cleanDomain,
        emails: [],
        fallback: true,
        message: "Hunter.io API key not configured. Add HUNTER_API_KEY to .env.local to enable email lookup.",
      });
    }

    // Hunter.io Domain Search API
    const hunterUrl = `https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(cleanDomain)}&api_key=${process.env.HUNTER_API_KEY}&limit=10`;

    const response = await fetch(hunterUrl);
    const data = await response.json();

    if (data.errors) {
      console.error("Hunter API error:", data.errors);
      return Response.json({
        domain: cleanDomain,
        emails: [],
        error: data.errors[0]?.details || "Hunter API error",
      });
    }

    // Format the results
    const emails = (data.data?.emails || []).map((e) => ({
      email: e.value,
      type: e.type, // "personal" or "generic"
      confidence: e.confidence,
      firstName: e.first_name,
      lastName: e.last_name,
      position: e.position,
      department: e.department,
      linkedin: e.linkedin,
      phone: e.phone_number,
      verified: e.verification?.status === "valid",
    }));

    return Response.json({
      domain: cleanDomain,
      company: data.data?.organization,
      pattern: data.data?.pattern, // e.g. "{first}.{last}@domain.com"
      totalEmails: data.data?.total || 0,
      emails,
    });
  } catch (err) {
    console.error("Find contacts error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
