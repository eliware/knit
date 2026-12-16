import { log as logger, redactText } from "@eliware/common";
import Repo from "../repo/loader.mjs";
import GitHub from "../webhook/payload-validator.mjs";
import EventRouter from "../../discord/event/router.mjs";
import EventHandlers from "../../discord/event/handlers.mjs";
import __knitModule0 from "../../discord/presence/manager.mjs";
import __knitModule1 from "./validation.mjs";
import __knitModule2 from "./routing.mjs";
import __knitModule3 from "./outcome.mjs";
import __knitModule4 from "./push.mjs";
import __knitModule5 from "./specialized-event.mjs";
const { getPresenceManager } = __knitModule0;
const { validateConsumerMessage } = __knitModule1;
const { resolveConsumerTarget } = __knitModule2;
const { finishConsumerOutcome } = __knitModule3;
const { routePushEvent } = __knitModule4;
const { processSpecializedEvent } = __knitModule5;
async function consume({
  message,
  log = logger,
  Repo: RepoMod = Repo,
  GitHub: GitHubMod = GitHub,
  Router: RouterMod = EventRouter,
  Handlers: HandlersMod = EventHandlers.defaultRegistry,
  runStore,
}) {
  const post = message.parsed;
  const event = message.event || "push";
  const presence = getPresenceManager();
  const repository = post?.repository?.full_name || "webhook";
  const deliveryId = message.deliveryId ?? null;
  let stage = "validation";
  try {
    await presence?.begin(repository, deliveryId);
    if (
      !validateConsumerMessage({
        GitHubMod,
        post,
        event,
        log,
      })
    ) {
      await finishConsumerOutcome({
        presence,
        outcome: {
          type: "validation-failed",
        },
        repository,
        deliveryId,
      });
      return false;
    }
    if (event === "push") {
      return await routePushEvent({
        message,
        log,
        RepoMod,
        RouterMod,
        presence,
        runStore,
      });
    }
    stage = "target_lookup";
    const target = await resolveConsumerTarget({
      RouterMod,
      RepoMod,
      post,
      event,
      log,
    });
    if (target.ignored) {
      if (target.kind === "repository")
        log.error("[Consumer] Repository target not found", {
          repository,
          ref: post?.ref || null,
          deliveryId,
          stage,
        });
      else log.info("[Consumer] Event ignored: no configured target", target.name);
      const isTag = await finishConsumerOutcome({
        presence,
        outcome: {
          type: "ignored-target",
          neutral: target.kind === "organization",
        },
        repository,
        deliveryId,
        post,
      });
      return isTag ? "ignored" : false;
    }
    stage = "event_handler";
    return await processSpecializedEvent({
      event,
      post,
      target,
      deliveryId,
      repository,
      log,
      HandlersMod,
      presence,
      runStore,
      runId: message.runId,
    });
  } catch (error) {
    log.error("[Consumer] Webhook processing failed", {
      repository,
      ref: post?.ref || null,
      deliveryId,
      stage,
      error: redactText(error?.message || error, {
        maxOutputLength: 300,
      }),
    });
    await finishConsumerOutcome({
      presence,
      outcome: {
        type: "processing-error",
      },
      repository,
      deliveryId,
    });
    return false;
  }
}
export default consume;
Object.assign(consume, {
  consume,
});
