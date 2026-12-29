import limitEmbedBudget from "../../../../src/discord/notifier/embed/budget.mjs";

test("reduces fields to the total text budget", () => {
  const embed = limitEmbedBudget(
    {
      title: "title",
      fields: Array.from({ length: 10 }, () => ({ name: "name", value: "x".repeat(1024) })),
    },
    6000,
  );
  const size =
    embed.title.length +
    embed.fields.reduce((n, field) => n + field.name.length + field.value.length, 0);
  expect(size).toBeLessThanOrEqual(6000);
});
