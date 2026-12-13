function getCookieSessionId(cookie = "") {
  const match = cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("knit_session="));
  if (!match) return null;
  try {
    return decodeURIComponent(match.slice("knit_session=".length));
  } catch {
    return null;
  }
}
export default getCookieSessionId;
Object.assign(getCookieSessionId, { getCookieSessionId });
