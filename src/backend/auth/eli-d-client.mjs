import { createEliDClient } from "@eliware/elid-client";
function createKnitEliDClient(env = process.env) {
  return createEliDClient({
    issuer: env.ELID_ISSUER_URL,
    clientId: env.ELID_CLIENT_ID,
    clientSecret: env.ELID_CLIENT_SECRET || undefined,
    redirectUri: env.ELID_REDIRECT_URI,
    scopes: (env.ELID_SCOPES || "openid profile").trim().split(/\s+/u),
    resource: env.ELID_RESOURCE || undefined,
  });
}
export default createKnitEliDClient;
Object.assign(createKnitEliDClient, { createKnitEliDClient });
