import __knitModule0 from "../../../../src/backend/repo/deployment/output.mjs";
const { createDeploymentOutput } = __knitModule0;
test("formats and redacts output from successful and failed commands", () => {
  const output = createDeploymentOutput();
  output.appendResult({
    command: "deploy --password=sample-secret",
    result: "ready",
    stderr: "",
    code: 0,
  });
  output.appendError("deploy --token=sample-secret", {
    stdout: "connection diagnostic sample-secret",
    stderr: "Authorization: Bearer sample-token",
    code: 2,
  });
  output.appendError("deploy", {
    stdout: "",
    stderr: "offline",
  });
  expect(output.toString()).toContain("ready");
  expect(output.toString()).toContain("Exit Code: 2");
  expect(output.toString()).toContain("Exit Code: 1");
  expect(output.toString()).not.toContain("sample-secret");
  expect(output.toString()).not.toContain("sample-token");
  expect(output.toString()).not.toContain("connection diagnostic");
});
