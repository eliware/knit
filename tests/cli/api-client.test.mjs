import { jest } from "@jest/globals";
import createApiClient from "../../src/cli/api-client.mjs";

test("sends bearer authentication to the configured API URL", async () => {
  const fetchFn = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ runs: [] }) });
  const request = createApiClient({
    apiUrl: "https://knit.example.test",
    token: "secret",
    fetchFn,
  });
  await expect(request("/api/runs")).resolves.toEqual({ runs: [] });
  expect(fetchFn).toHaveBeenCalledWith(new URL("/api/runs", "https://knit.example.test"), {
    headers: { authorization: "Bearer secret" },
  });
});

test("rejects missing tokens and failed API responses", async () => {
  expect(() => createApiClient({ token: "" })).toThrow("Set KNIT_API_TOKEN");
  const request = createApiClient({
    token: "secret",
    fetchFn: async () => ({ ok: false, status: 403 }),
  });
  await expect(request("/api/runs")).rejects.toThrow("@eliware/knit API returned HTTP 403");
});

test("requires HTTPS for remote API URLs", () => {
  expect(() => createApiClient({ apiUrl: "http://knit.example.test", token: "secret" })).toThrow(
    "Use HTTPS for remote @eliware/knit API URLs.",
  );
  expect(() => createApiClient({ apiUrl: "http://127.0.0.1:1100", token: "secret" })).not.toThrow();
});
