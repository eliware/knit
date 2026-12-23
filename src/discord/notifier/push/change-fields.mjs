import collectPushChanges from "./changes.mjs";
import markdown from "../markdown.mjs";
const { escapeDiscordMarkdown } = markdown;
function pushChangeFields(post) {
  const files = collectPushChanges(post);
  return [
    ["added", "New"],
    ["removed", "Deleted"],
    ["modified", "Modified"],
  ]
    .filter(([key]) => files[key].size)
    .map(([key, label]) => ({
      name: `${label} (${files[key].size})`,
      value: [...files[key]].map(escapeDiscordMarkdown).join("\n"),
      inline: false,
    }));
}
export default pushChangeFields;
