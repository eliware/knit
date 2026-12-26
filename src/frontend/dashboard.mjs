const root = document.querySelector("#dashboard");
const login = document.querySelector("#login");
const runs = document.querySelector("#runs");
const details = document.querySelector("#details");
function element(name, text) {
  const node = document.createElement(name);
  node.textContent = text;
  return node;
}
async function loadRuns() {
  const response = await fetch("/api/runs", { credentials: "same-origin" });
  if (response.status === 401) {
    login.hidden = false;
    root.hidden = true;
    return;
  }
  if (!response.ok) throw new Error("@eliware/knit could not load run history.");
  login.hidden = true;
  root.hidden = false;
  const data = await response.json();
  runs.replaceChildren();
  for (const run of data.runs) {
    const button = element("button", `${run.repository || "Webhook"} · ${run.status} · ${run.id}`);
    button.addEventListener("click", () => loadRun(run.id).catch(showError));
    runs.append(button);
  }
}
async function loadRun(id) {
  const response = await fetch(`/api/runs/${encodeURIComponent(id)}`, {
    credentials: "same-origin",
  });
  if (!response.ok) throw new Error("@eliware/knit could not load this run.");
  const data = await response.json();
  details.replaceChildren(element("h2", `Run ${data.run.id}`));
  if (data.run.storage_limit_reached)
    details.append(
      element(
        "p",
        "The database size limit prevented @eliware/knit from storing some command output.",
      ),
    );
  for (const step of data.steps) {
    details.append(element("h3", `${step.position}. ${step.status}: ${step.command}`));
    details.append(element("pre", `${step.stdout}${step.stderr}`));
  }
}
document.querySelector("#refresh").addEventListener("click", () => loadRuns().catch(showError));
function showError(error) {
  document.querySelector("#message").textContent = error.message;
}
loadRuns().catch(showError);
