export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const query = String(req.query?.q || "").trim();
  const page = Math.max(1, Number.parseInt(req.query?.page || "1", 10) || 1);

  if (!query) {
    return res.status(400).json({ error: "Missing search query (?q=)" });
  }

  const readToken = process.env.TMDB_READ_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;

  if (!readToken && !apiKey) {
    return res.status(500).json({
      error: "Server TMDB credentials are not configured",
    });
  }

  const url = new URL("https://api.themoviedb.org/3/search/movie");
  url.searchParams.set("query", query);
  url.searchParams.set("page", String(page));
  url.searchParams.set("include_adult", "false");

  const headers = { Accept: "application/json" };
  if (readToken) {
    headers.Authorization = `Bearer ${readToken}`;
  } else {
    url.searchParams.set("api_key", apiKey);
  }

  try {
    const upstream = await fetch(url, { headers });
    const payload = await upstream.json();

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: payload?.status_message || "TMDB search failed",
      });
    }

    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json(payload);
  } catch {
    return res.status(502).json({ error: "Unable to reach TMDB" });
  }
}
