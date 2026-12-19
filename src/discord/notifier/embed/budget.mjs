import textLimit from "../text-limit.mjs";
const DISCORD_EMBED_TOTAL_LIMIT = 6000;
function textLength(value) {
  return typeof value === "string" ? value.length : 0;
}
function limitEmbedBudget(embed) {
  const textSize = () =>
    textLength(embed.title) +
    textLength(embed.description) +
    textLength(embed.footer?.text) +
    textLength(embed.author?.name) +
    (embed.fields || []).reduce(
      (size, field) => size + textLength(field.name) + textLength(field.value),
      0,
    );
  const reduceText = (get, set) => {
    const value = get();
    const excess = textSize() - DISCORD_EMBED_TOTAL_LIMIT;
    if (excess > 0 && typeof value === "string")
      set(textLimit(value, Math.max(0, value.length - excess)));
  };
  reduceText(
    () => embed.description,
    (value) => {
      embed.description = value;
    },
  );
  for (const field of embed.fields || []) {
    reduceText(
      () => field.value,
      (value) => {
        field.value = value;
      },
    );
  }
  for (const component of [
    [() => embed.title, (value) => (embed.title = value)],
    [() => embed.footer?.text, (value) => (embed.footer.text = value)],
    [() => embed.author?.name, (value) => (embed.author.name = value)],
    ...(embed.fields || []).map((field) => [() => field.name, (value) => (field.name = value)]),
  ]) {
    reduceText(component[0], component[1]);
  }
  return embed;
}
export default limitEmbedBudget;
