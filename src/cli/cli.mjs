import parseArguments from "./arguments.mjs";
import createApiClient from "./api-client.mjs";
import reportCliError from "./errors.mjs";
import writeHelp from "./help.mjs";

const finishedStatuses = new Set(["succeeded", "failed", "ignored", "unknown"]);

async function runCommand(command, { request, write, wait }) {
  if (command.type === "runs") {
    write(JSON.stringify(await request("/api/runs"), null, 2));
    return 0;
  }
  const path = `/api/runs/${encodeURIComponent(command.id)}`;
  if (command.type === "run") {
    write(JSON.stringify(await request(path), null, 2));
    return 0;
  }
  let position = 0;
  let status = "running";
  do {
    const result = await request(`${path}/logs?after=${position}`);
    for (const step of result.steps) {
      write(JSON.stringify(step));
      position = step.position;
    }
    status = result.status;
    if (command.follow && !finishedStatuses.has(status)) await wait(1000);
  } while (command.follow && !finishedStatuses.has(status));
  return 0;
}

async function runCli(
  args,
  {
    version,
    write = (text) => process.stdout.write(`${text}\n`),
    writeError = (text) => process.stderr.write(`${text}\n`),
    setupRuntime,
    apiClientFactory = createApiClient,
    wait = (duration) => new Promise((resolve) => setTimeout(resolve, duration)),
  } = {},
) {
  const command = parseArguments(args);
  if (command.type === "help") {
    writeHelp(write);
    return 0;
  }
  if (command.type === "version") {
    write(version);
    return 0;
  }
  if (command.type === "unknown") {
    writeError(`Unknown command or arguments: ${command.argument}`);
    writeHelp(write);
    return 2;
  }
  const runtime = setupRuntime?.();
  try {
    const request = apiClientFactory();
    return await runCommand(command, { request, write, wait });
  } catch (error) {
    return reportCliError(error, writeError);
  } finally {
    runtime?.removeHandlers();
  }
}

export default runCli;
Object.assign(runCli, { runCli, runCommand });
