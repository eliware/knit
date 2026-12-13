import { log as logger } from "@eliware/common";
import Consumer from "./consumer.mjs";
import __knitModule0 from "./publisherQueue.mjs";
import __knitModule1 from "./publisherState.mjs";
import __knitModule2 from "./publisher/task-drainer.mjs";
const { enqueuePublisherTask, MAX_PENDING_PUBLISHER_TASKS } = __knitModule0;
const { recordPublisherMetric } = __knitModule1;
const { processTasks } = __knitModule2;
function publish({
  raw,
  parsed,
  event = "push",
  deliveryId = null,
  runId,
  runStore,
  log,
  ConsumerMod = Consumer,
  schedule = setImmediate,
}) {
  const activeLog = log ?? logger;
  const task = {
    raw,
    parsed,
    event,
    deliveryId,
    ...(runId ? { runId } : {}),
    ...(runStore ? { runStore } : {}),
    ...(log
      ? {
          log,
        }
      : {}),
  };
  const queued = enqueuePublisherTask(task);
  if (queued === null) {
    const error = Object.assign(new Error("Publisher queue is full"), {
      code: "PUBLISHER_QUEUE_FULL",
    });
    activeLog.error?.("[Publisher] Pending task limit reached", {
      maxPending: MAX_PENDING_PUBLISHER_TASKS,
    });
    throw error;
  }
  if (!queued) {
    recordPublisherMetric("duplicates");
    activeLog.info("[Publisher] Duplicate request ignored", deliveryId);
    return false;
  }
  recordPublisherMetric("queued");
  activeLog.info("[Publisher] Queuing payload for publish");
  schedule(() => processTasks(ConsumerMod));
  return true;
}
export default publish;
Object.assign(publish, {
  processTasks,
  publish,
});
