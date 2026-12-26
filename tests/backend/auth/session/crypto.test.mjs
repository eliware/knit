import createSessionCrypto from "../../../../src/backend/auth/session/crypto.mjs";

test("hashes session IDs and encrypts session data", () => {
  const crypto = createSessionCrypto("secret-value");
  const session = {
    identity: { subject: "user-1" },
    cookie: { expires: "2026-12-14T00:00:00.000Z" },
  };
  const encrypted = crypto.encrypt(session);
  expect(crypto.hash("session-id")).toBe(crypto.hash("session-id"));
  expect(crypto.hash("session-id")).not.toBe("session-id");
  expect(encrypted).not.toContain("user-1");
  expect(crypto.decrypt(encrypted)).toEqual({
    identity: { subject: "user-1" },
    cookie: { expires: new Date("2026-12-14T00:00:00.000Z") },
  });
});

test("rejects an unsupported session envelope version", () => {
  expect(() => createSessionCrypto("secret").decrypt({ version: 2 })).toThrow(
    "Unsupported @eliware/knit session data version",
  );
});
