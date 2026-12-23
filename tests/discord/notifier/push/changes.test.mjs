import __knitModule0 from "../../../../src/discord/notifier/push/changes.mjs";
const { collectPushChanges } = __knitModule0;
test("deduplicates changed paths and gives modified paths precedence", () => {
  const changes = collectPushChanges({
    commits: [
      {
        added: ["new", "shared"],
        removed: ["gone", "shared"],
        modified: ["changed"],
      },
      {
        added: ["new"],
        modified: ["shared"],
      },
    ],
    head_commit: {
      added: ["head"],
      removed: ["gone"],
      modified: ["changed"],
    },
  });
  expect([...changes.added]).toEqual(["new", "head"]);
  expect([...changes.removed]).toEqual(["gone"]);
  expect([...changes.modified]).toEqual(["changed", "shared"]);
});
test("ignores malformed change lists", () => {
  const changes = collectPushChanges({
    commits: [
      {
        added: "bad",
        removed: [],
        modified: ["valid"],
      },
    ],
    head_commit: {
      added: [],
      removed: "bad",
      modified: null,
    },
  });
  expect([...changes.added]).toEqual([]);
  expect([...changes.removed]).toEqual([]);
  expect([...changes.modified]).toEqual(["valid"]);
});
