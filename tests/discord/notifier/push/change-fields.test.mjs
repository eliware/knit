import pushChangeFields from "../../../../src/discord/notifier/push/change-fields.mjs";
test("formats collected changes as Discord embed fields", () => {
  expect(
    pushChangeFields({
      commits: [
        {
          added: ["new"],
          removed: ["gone"],
          modified: ["same", "edited"],
        },
      ],
      head_commit: {
        added: ["same"],
      },
    }),
  ).toEqual([
    {
      name: "New (1)",
      value: "new",
      inline: false,
    },
    {
      name: "Deleted (1)",
      value: "gone",
      inline: false,
    },
    {
      name: "Modified (2)",
      value: "same\nedited",
      inline: false,
    },
  ]);
});
