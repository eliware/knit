import textLimit from "../text-limit.mjs";

const DISCORD_EMBED_FIELD_NAME_LIMIT = 256;
const DISCORD_EMBED_FIELD_VALUE_LIMIT = 1024;

function limitEmbedFields(embed) {
  if (Array.isArray(embed.fields)) {
    embed.fields = embed.fields.slice(0, 25).map((field) => ({
      ...field,
      name: textLimit(field.name || "", DISCORD_EMBED_FIELD_NAME_LIMIT),
      value: textLimit(field.value || "", DISCORD_EMBED_FIELD_VALUE_LIMIT),
    }));
  }
  return embed;
}
export default limitEmbedFields;
Object.assign(limitEmbedFields, { DISCORD_EMBED_FIELD_VALUE_LIMIT });
