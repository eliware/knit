import createSessionCompareAndSet from "../../../../src/backend/auth/session/compare-and-set.mjs";

test("rejects an update when the session generation no longer exists", async () => {
  const compareAndSet = createSessionCompareAndSet({
    pool: { execute: async () => [[]] },
    sessionCrypto: { hash: String },
    once: (callback) => callback,
    reportError: (_operation, error, callback) => callback(error),
  });
  await expect(
    new Promise((resolve, reject) =>
      compareAndSet("session", "old", {}, (error) => (error ? reject(error) : resolve())),
    ),
  ).rejects.toMatchObject({ code: "ENOENT" });
});
