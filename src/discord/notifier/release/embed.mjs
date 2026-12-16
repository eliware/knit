import __knitModule0 from "../discordMarkdown.mjs";
import __knitModule1 from "../push/author.mjs";
const { escapeDiscordMarkdown } = __knitModule0;
const { createPushAuthor } = __knitModule1;
function createReleaseEmbed(post) {
  const repository = post.repository?.full_name;
  const tag = post.ref.replace("refs/tags/", "");
  const name = escapeDiscordMarkdown(repository?.split("/").pop() || "Unknown Repository");
  const url =
    repository && tag
      ? `https://github.com/${repository}/releases/tag/${encodeURIComponent(tag)}`
      : post.repository?.html_url || "";
  const embed = {
    title: `${name} ${escapeDiscordMarkdown(tag)} has been released! 🎉`,
    url,
    color: 0xffd700,
    timestamp: new Date().toISOString(),
    thumbnail: {
      url: "https://eliware.org/logos/eliware_64.png",
    },
    footer: {
      text: "GitHub Tag Push Event",
    },
  };
  embed.author = createPushAuthor(post);
  return embed;
}
export default createReleaseEmbed;
Object.assign(createReleaseEmbed, {
  createReleaseEmbed,
});
