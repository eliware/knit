import __knitModule0 from "./outcome.mjs";
const { finishConsumerOutcome } = __knitModule0;
async function processSpecializedEvent({
  event,
  post,
  target,
  deliveryId,
  repository,
  log,
  HandlersMod,
  presence,
  runId,
  runStore,
}) {
  log.info("[Consumer] Non-push event routed for specialized handling", {
    event,
    repository,
    ref: post?.ref || null,
    deliveryId,
  });
  if (runId && runStore) await runStore.startRun(runId);
  let result;
  try {
    result = await HandlersMod.dispatch({ event, post, target, deliveryId, log });
  } catch (error) {
    if (runId && runStore) await runStore.finishRun(runId, "failed");
    throw error;
  }
  if (runId && runStore) await runStore.finishRun(runId, result ? "succeeded" : "failed");
  await finishConsumerOutcome({
    presence,
    outcome: {
      type: "specialized",
      result,
    },
    repository,
    deliveryId,
  });
  return result;
}
export default processSpecializedEvent;
Object.assign(processSpecializedEvent, {
  processSpecializedEvent,
});
