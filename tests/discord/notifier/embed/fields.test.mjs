import limitEmbedFields from "../../../../src/discord/notifier/embed/fields.mjs";
test("limits individual field values", () => {
  const embed = limitEmbedFields({ fields: [{ name: "n".repeat(300), value: "v".repeat(2000) }] });
  expect(embed.fields[0].name.length).toBeLessThanOrEqual(256);
  expect(embed.fields[0].value.length).toBeLessThanOrEqual(1024);
});
