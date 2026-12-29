import __knitModule0 from "../../../shared/webhook/environment.mjs";
import { redactText } from "@eliware/common";
import __knitModule1 from "./log.mjs";
import __knitModule2 from "./output.mjs";
import __knitModule3 from "../target-policy.mjs";
const { createWebhookEnvironment } = __knitModule0;
const { logDeploymentCommand, logDeploymentFailure } = __knitModule1;
const { createDeploymentOutput } = __knitModule2;
const { validateDeploymentTarget } = __knitModule3;
function skippedStep(command, onStep) {
  return onStep?.({
    command,
    status: "skipped",
    exitCode: null,
    durationMs: 0,
    stdout: "",
    stderr: "",
  });
}
async function runDeployments({
  deployments,
  targets,
  body,
  event,
  deliveryId,
  sshExec,
  stopOnError,
  log,
  onStep,
}) {
  const output = createDeploymentOutput();
  let failed = false;
  let storageLimitReached = false;
  const context = {
    repository: body?.repository?.full_name || null,
    ref: body?.ref || null,
    deliveryId: deliveryId ?? null,
  };
  for (const [deploymentIndex, deployment] of deployments.entries()) {
    const target = validateDeploymentTarget({ deployment, targets, context, log });
    const environment = createWebhookEnvironment({ body, event, deliveryId });
    for (const [commandIndex, command] of deployment.commands.entries()) {
      const startedAt = Date.now();
      try {
        const results = await sshExec({
          host: target.host,
          username: target.user,
          commands: [command],
          cwd: deployment.cwd,
          privateKeyPath: target.identity,
          knownHostsPath: target.knownHosts,
          hostCaPath: target.hostCa,
          env: environment,
          commandTimeout: deployment.timeoutMs,
        });
        const result = results[0];
        if (!result) throw new Error("SSH client returned no command result");
        logDeploymentCommand({ log, context, deployment, result });
        output.appendResult(result);
        const stepLimitReached = await onStep?.({
          command,
          status: result.code === 0 ? "succeeded" : "failed",
          exitCode: result.code,
          durationMs: result.duration ?? Date.now() - startedAt,
          stdout: result.stdout ?? result.result ?? "",
          stderr: result.stderr ?? "",
        });
        if (stepLimitReached) {
          failed = true;
          storageLimitReached = true;
          for (const pending of deployment.commands.slice(commandIndex + 1))
            await skippedStep(pending, onStep);
          break;
        }
        if (result.code !== 0) {
          failed = true;
          for (const pending of deployment.commands.slice(commandIndex + 1))
            await skippedStep(pending, onStep);
          break;
        }
      } catch (error) {
        output.appendError(command, error);
        logDeploymentFailure({
          log,
          context,
          target: deployment.target,
          stage: "ssh_execution",
          durationMs: Date.now() - startedAt,
          error,
        });
        await onStep?.({
          command,
          status: "failed",
          exitCode: error.code || 1,
          durationMs: Date.now() - startedAt,
          stdout: "",
          stderr: redactText(error.message || ""),
        });
        failed = true;
        for (const pending of deployment.commands.slice(commandIndex + 1))
          await skippedStep(pending, onStep);
        break;
      }
    }
    if (failed && (stopOnError || storageLimitReached)) {
      for (const pendingDeployment of deployments.slice(deploymentIndex + 1))
        for (const pending of pendingDeployment.commands) await skippedStep(pending, onStep);
      break;
    }
  }
  return { output: output.toString(), failed };
}
export default runDeployments;
Object.assign(runDeployments, { runDeployments });
