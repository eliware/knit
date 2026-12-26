import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

function createSessionCrypto(secret) {
  const key = createHash("sha256").update("eliware-knit-session-data\0").update(secret).digest();
  const hashKey = createHmac("sha256", secret).update("eliware-knit-session-id\0").digest();
  const hash = (value) => createHmac("sha256", hashKey).update(String(value)).digest("hex");
  return {
    hash,
    encrypt(session) {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const data = Buffer.concat([cipher.update(JSON.stringify(session)), cipher.final()]);
      return JSON.stringify({
        version: 1,
        iv: iv.toString("base64url"),
        tag: cipher.getAuthTag().toString("base64url"),
        data: data.toString("base64url"),
      });
    },
    decrypt(value) {
      const envelope = typeof value === "string" ? JSON.parse(value) : value;
      if (envelope.version !== 1) throw new Error("Unsupported @eliware/knit session data version");
      const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.iv, "base64url"));
      decipher.setAuthTag(Buffer.from(envelope.tag, "base64url"));
      const data = Buffer.concat([
        decipher.update(Buffer.from(envelope.data, "base64url")),
        decipher.final(),
      ]);
      const session = JSON.parse(data.toString("utf8"));
      if (session.cookie?.expires) session.cookie.expires = new Date(session.cookie.expires);
      return session;
    },
  };
}

export default createSessionCrypto;
Object.assign(createSessionCrypto, { createSessionCrypto });
