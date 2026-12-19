import { log as logger } from "@eliware/common";
async function processPublisherTask({ task, ConsumerMod, recordMetric }) {
  const { raw, parsed, event, deliveryId, runId, runStore, log = logger } = task;
  recordMetric("processed");
  try {
    log.info("[Publisher] Sending payload to Consumer", {
      deliveryId,
    });
    if (runId && runStore) await runStore.startRun(runId);
    const succeeded = await ConsumerMod.consume({
      message: {
        raw,
        parsed,
        event,
        deliveryId,
        runId,
      },
      log,
      runStore,
    });
    const status = succeeded === "ignored" ? "ignored" : succeeded ? "succeeded" : "failed";
    if (runId && runStore) await runStore.finishRun(runId, status);
    if (!succeeded) throw new Error("Consumer returned false");
    recordMetric("succeeded");
    return true;
  } catch (error) {
    if (runId && runStore) {
      try {
        await runStore.finishRun(runId, "failed");
      } catch (persistenceError) {
        log.error("[Publisher] Could not record run failure", persistenceError);
      }
    }
    recordMetric("failed");
    log.error("[Publisher] Error sending to Consumer:", error);
    return false;
  }
}
export default processPublisherTask;
Object.assign(processPublisherTask, {
  processPublisherTask,
});
