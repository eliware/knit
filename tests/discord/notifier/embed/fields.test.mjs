import limitEmbedFields from "../../../../src/discord/notifier/embed/fields.mjs";
test("limits individual field values", () => {
  const embed = limitEmbedFields({ fields: [{ name: "n".repeat(300), value: "v".repeat(2000) }] });
  expect(embed.fields[0].name.length).toBeLessThanOrEqual(256);
  expect(embed.fields[0].value.length).toBeLessThanOrEqual(1024);
});
it("limits field count and values", () => {
  const embed = limitEmbedFields({
    title: "x",
    description: "short",
    fields: Array.from(
      {
        length: 30,
      },
      () => ({
        name: "n".repeat(300),
        value: "v".repeat(2000),
      }),
    ),
  });
  expect(embed.fields).toHaveLength(25);
  expect(
    embed.fields.every((field) => field.value.length <= 1024 && field.name.length <= 256),
  ).toBe(true);
});
test("keeps empty embed field values", () => {
  const embed = limitEmbedFields({
    fields: [
      {
        name: "",
        value: "",
      },
    ],
  });
  expect(embed.fields).toEqual([
    {
      name: "",
      value: "",
    },
  ]);
});
