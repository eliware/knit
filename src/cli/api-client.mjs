export default function createApiClient({
  apiUrl = process.env.KNIT_API_URL || "http://127.0.0.1:1100",
  token = process.env.KNIT_API_TOKEN || "",
  fetchFn = fetch,
} = {}) {
  if (!token) throw new Error("Set KNIT_API_TOKEN before using the @eliware/knit API.");
  const endpoint = new URL(apiUrl);
  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname);
  if (endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && localHost))
    throw new Error("Use HTTPS for remote @eliware/knit API URLs.");
  return async function request(path) {
    const response = await fetchFn(new URL(path, endpoint), {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`@eliware/knit API returned HTTP ${response.status}`);
    return response.json();
  };
}
