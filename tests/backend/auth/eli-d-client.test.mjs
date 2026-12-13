import createKnitEliDClient from "../../../src/backend/auth/eli-d-client.mjs";
test("creates an OIDC client from the supplied runtime configuration", () => {
  const client = createKnitEliDClient({
    ELID_ISSUER_URL: "https://login.example.test",
    ELID_CLIENT_ID: "knit",
    ELID_REDIRECT_URI: "https://knit.example.test/auth/callback",
    ELID_SCOPES: "openid profile",
  });
  expect(client.createAuthorizationRequest).toBeInstanceOf(Function);
  const configured = createKnitEliDClient({
    ELID_ISSUER_URL: "https://login.example.test",
    ELID_CLIENT_ID: "knit",
    ELID_CLIENT_SECRET: "client-value",
    ELID_REDIRECT_URI: "https://knit.example.test/auth/callback",
    ELID_RESOURCE: "https://api.example.test/",
  });
  expect(configured.exchangeAuthorizationCode).toBeInstanceOf(Function);
  const previous = {
    issuer: process.env.ELID_ISSUER_URL,
    clientId: process.env.ELID_CLIENT_ID,
    redirect: process.env.ELID_REDIRECT_URI,
    scopes: process.env.ELID_SCOPES,
  };
  process.env.ELID_ISSUER_URL = "https://login.example.test";
  process.env.ELID_CLIENT_ID = "knit";
  process.env.ELID_REDIRECT_URI = "https://knit.example.test/auth/callback";
  delete process.env.ELID_SCOPES;
  expect(createKnitEliDClient().createAuthorizationRequest).toBeInstanceOf(Function);
  if (previous.issuer === undefined) delete process.env.ELID_ISSUER_URL;
  else process.env.ELID_ISSUER_URL = previous.issuer;
  if (previous.clientId === undefined) delete process.env.ELID_CLIENT_ID;
  else process.env.ELID_CLIENT_ID = previous.clientId;
  if (previous.redirect === undefined) delete process.env.ELID_REDIRECT_URI;
  else process.env.ELID_REDIRECT_URI = previous.redirect;
  if (previous.scopes === undefined) delete process.env.ELID_SCOPES;
  else process.env.ELID_SCOPES = previous.scopes;
});
