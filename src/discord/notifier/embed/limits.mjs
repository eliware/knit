import textLimit from "../text-limit.mjs";
import limitEmbedFields from "./fields.mjs";
import limitEmbedBudget from "./budget.mjs";

const DISCORD_EMBED_DESCRIPTION_LIMIT = 4096;
const DISCORD_EMBED_TOTAL_LIMIT = 6000;
const DISCORD_EMBED_TITLE_LIMIT = 256;
const DISCORD_EMBED_AUTHOR_LIMIT = 256;
const DISCORD_EMBED_FOOTER_LIMIT = 2048;

function limitEmbed(embed) {
  if (typeof embed.title === "string")
    embed.title = textLimit(embed.title, DISCORD_EMBED_TITLE_LIMIT);
  if (typeof embed.description === "string")
    embed.description = textLimit(embed.description, DISCORD_EMBED_DESCRIPTION_LIMIT);
  if (typeof embed.footer?.text === "string")
    embed.footer.text = textLimit(embed.footer.text, DISCORD_EMBED_FOOTER_LIMIT);
  if (typeof embed.author?.name === "string")
    embed.author.name = textLimit(embed.author.name, DISCORD_EMBED_AUTHOR_LIMIT);
  return limitEmbedBudget(limitEmbedFields(embed), DISCORD_EMBED_TOTAL_LIMIT);
}
export default limitEmbed;
Object.assign(limitEmbed, {
  limitEmbed,
  DISCORD_EMBED_DESCRIPTION_LIMIT,
  DISCORD_EMBED_TOTAL_LIMIT,
  DISCORD_EMBED_FIELD_VALUE_LIMIT: limitEmbedFields.DISCORD_EMBED_FIELD_VALUE_LIMIT,
});
