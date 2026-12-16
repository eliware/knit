import { log as logger } from "@eliware/common";
import __knitModule0 from "./creation.mjs";
const { createAnnouncementChannel, GUILD_ANNOUNCEMENT } = __knitModule0;
async function provisionAnnouncementChannel({
  guild,
  name,
  privateRepository,
  repository,
  log = logger,
}) {
  const channels = await guild.channels.fetch();
  const existing = channels.find((channel) => {
    if (channel?.name !== name || channel?.type !== GUILD_ANNOUNCEMENT) return false;
    const overwrites = channel.permissionOverwrites?.cache;
    const everyoneId = guild.roles?.everyone?.id;
    if (!overwrites || !everyoneId)
      throw new Error("Repository channel visibility cannot be verified");
    const everyone = overwrites.get(everyoneId);
    const privateChannel = Boolean(everyone?.deny?.has("ViewChannel"));
    return privateChannel === Boolean(privateRepository);
  });
  if (existing) return existing;
  return createAnnouncementChannel({
    guild,
    name,
    privateRepository,
    repository,
    log,
  });
}
export default provisionAnnouncementChannel;
Object.assign(provisionAnnouncementChannel, {
  provisionAnnouncementChannel,
});
