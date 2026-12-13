export default function createApiClient({
  apiUrl = process.env.KNIT_API_URL || "http://127.0.0.1:1100",
  token = process.env.KNIT_API_TOKEN || "",
  fetchFn = fetch,
} = {}) {
  if (!token) throw new Error("Set KNIT_API_TOKEN before using the Knit API.");
  return async function request(path) {
    const response = await fetchFn(new URL(path, apiUrl), {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`Knit API returned HTTP ${response.status}`);
    return response.json();
  };
}
