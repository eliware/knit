import { log as logger } from "@eliware/common";
import Publisher from "../publisher/index.mjs";
import __knitModule0 from "../../shared/webhook/event-details.mjs";
import __knitModule1 from "./signature.mjs";
const { projectWebhookEventDetails } = __knitModule0;
const { validateWebhookSignature } = __knitModule1;
function createWebhookProcessor({
  publisher = Publisher,
  runStore,
  log = logger,
  SignatureValidatorMod,
} = {}) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET || "";
  return {
    /**
     * Processes an incoming webhook request.
     * @param {Object} req - Fastify request object.
     * @param {Object} reply - Fastify reply object.
     */
    async process(req, reply) {
      let runId;
      let signatureValidated = false;
      try {
        const rawData = req.rawBody;
        const data = req.body;
        validateWebhookSignature({
          body: rawData,
          signature: req.headers["x-hub-signature-256"],
          secret,
          log,
          SignatureValidatorMod,
        });
        signatureValidated = true;
        log.info("[WebhookProcessor] Signature validated");
        const event = req.headers["x-github-event"] || "push";
        const deliveryId = req.headers["x-github-delivery"] || null;
        const details = projectWebhookEventDetails({
          data,
          event,
          deliveryId,
        });
        log.info("[WebhookProcessor] GitHub event received", details);
        if (runStore) {
          let saved;
          try {
            saved = await runStore.createRun({
              deliveryId,
              event,
              repository: details.repository,
              ref: data?.ref || null,
              before: data?.before || null,
              after: data?.after || null,
              target: null,
            });
          } catch (error) {
            error.code = "PERSISTENCE_FAILED";
            throw error;
          }
          runId = saved.id;
          if (saved.duplicate) return reply.code(200).send();
        }
        publisher.publish({
          raw: rawData,
          parsed: data,
          event,
          deliveryId,
          log,
          ...(runStore ? { runId, runStore } : {}),
        });
        log.info("[WebhookProcessor] Published data to Publisher");
        reply.code(200).send();
      } catch (err) {
        if (runId && runStore) {
          if (err?.code === "PUBLISHER_QUEUE_FULL") await runStore.discardQueuedRun(runId);
          else await runStore.finishRun(runId, "failed");
        }
        log.error("[WebhookProcessor] Error:", err.message || err);
        const status = ["PUBLISHER_QUEUE_FULL", "PERSISTENCE_FAILED"].includes(err?.code)
          ? 503
          : signatureValidated
            ? 500
            : 400;
        reply.code(status).send("Webhook processing failed.");
      }
    },
  };
}
export default createWebhookProcessor;
Object.assign(createWebhookProcessor, {
  createWebhookProcessor,
});
