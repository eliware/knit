import { jest } from "@jest/globals";
function installDom() {
  const elements = Object.fromEntries(
    ["#dashboard", "#login", "#runs", "#details", "#message", "#refresh"].map((key) => [
      key,
      {
        hidden: true,
        textContent: "",
        children: [],
        listeners: {},
        replaceChildren(...nodes) {
          this.children = nodes;
        },
        append(...nodes) {
          this.children.push(...nodes);
        },
        addEventListener(name, callback) {
          this.listeners[name] = callback;
        },
      },
    ]),
  );
  globalThis.document = {
    querySelector: (key) => elements[key],
    createElement: (name) => ({
      name,
      textContent: "",
      listeners: {},
      addEventListener(event, callback) {
        this.listeners[event] = callback;
      },
    }),
  };
  return elements;
}
test("shows sign-in when a dashboard session is missing", async () => {
  const elements = installDom();
  globalThis.fetch = jest.fn().mockResolvedValue({ status: 401 });
  jest.resetModules();
  await import("../../src/frontend/dashboard.mjs");
  await Promise.resolve();
  await Promise.resolve();
  expect(elements["#login"].hidden).toBe(false);
  expect(elements["#dashboard"].hidden).toBe(true);
});
test("loads runs, shows step details, and reports API failures", async () => {
  const elements = installDom();
  const fetchFn = jest
    .fn()
    .mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({
        runs: [
          { id: "r1", repository: "eliware/knit", status: "succeeded" },
          { id: "r2", status: "failed" },
        ],
      }),
    })
    .mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({
        run: { id: "r1", storage_limit_reached: 1 },
        steps: [
          { position: 1, status: "failed", command: "deploy", stdout: "", stderr: "limited" },
        ],
      }),
    })
    .mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({ run: { id: "r2" }, steps: [] }),
    })
    .mockResolvedValueOnce({ status: 404, ok: false })
    .mockResolvedValueOnce({ status: 503, ok: false })
    .mockRejectedValueOnce(new Error("offline"));
  globalThis.fetch = fetchFn;
  jest.resetModules();
  await import("../../src/frontend/dashboard.mjs");
  await Promise.resolve();
  await Promise.resolve();
  expect(elements["#dashboard"].hidden).toBe(false);
  expect(elements["#runs"].children).toHaveLength(2);
  await elements["#runs"].children[0].listeners.click();
  expect(elements["#details"].children.map((node) => node.textContent).join(" ")).toContain(
    "database size limit",
  );
  await elements["#runs"].children[1].listeners.click();
  expect(
    elements["#details"].children.some((node) => node.textContent.includes("database size limit")),
  ).toBe(false);
  await elements["#runs"].children[1].listeners.click();
  expect(elements["#message"].textContent).toBe("@eliware/knit could not load this run.");
  await elements["#refresh"].listeners.click();
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  expect(elements["#message"].textContent).toBe("@eliware/knit could not load run history.");
  elements["#refresh"].listeners.click();
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  expect(elements["#message"].textContent).toBe("offline");
});
