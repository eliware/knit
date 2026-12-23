import limitEmbedFields from "./fields.mjs";
import limitEmbedBudget from "./budget.mjs";
function limitEmbed(embed) {
  return limitEmbedBudget(limitEmbedFields(embed));
}
export default limitEmbed;
Object.assign(limitEmbed, {
  limitEmbed,
  DISCORD_EMBED_DESCRIPTION_LIMIT: limitEmbedFields.DISCORD_EMBED_DESCRIPTION_LIMIT,
  DISCORD_EMBED_TOTAL_LIMIT: limitEmbedFields.DISCORD_EMBED_TOTAL_LIMIT,
  DISCORD_EMBED_FIELD_VALUE_LIMIT: limitEmbedFields.DISCORD_EMBED_FIELD_VALUE_LIMIT,
});
