import "../../../test-fixtures/silenceConsole.mjs";
import { jest } from "@jest/globals";
import __knitModule0 from "../../../src/discord/channel/identity.mjs";
import __knitModule1 from "../../../src/discord/channel/creation.mjs";
import __knitModule2 from "../../../src/discord/channel/resolver.mjs";
const { createChannelIdentity: channelName } = __knitModule0;
const { GUILD_ANNOUNCEMENT } = __knitModule1;
const { createChannelResolver } = __knitModule2;
function clientWith(channels = []) {
  const created = [];
  const create = jest.fn(async (options) => {
    const channel = {
      id: `new-${created.length}`,
      edit: jest.fn(),
      topic: undefined,
      permissionOverwrites: {
        cache: new Map(),
        edit: jest.fn(),
      },
    };
    created.push({
      channel,
      options,
    });
    return channel;
  });
  const guild = {
    roles: {
      everyone: {
        id: "everyone",
      },
    },
    channels: {
      fetch: jest.fn().mockResolvedValue({
        find: (fn) => channels.find(fn),
      }),
      create,
    },
  };
  return {
    client: {
      user: {
        id: "bot",
      },
      guilds: {
        fetch: jest.fn().mockResolvedValue(guild),
      },
    },
    guild,
    created,
  };
}
test("uses Discord's announcement channel type", () => {
  expect(GUILD_ANNOUNCEMENT).toBe(5);
});
test("checks the guild channel list and reuses the repo channel on each event", async () => {
  const existing = {
    id: "channel-1",
    name: channelName("eliware/app"),
    type: 5,
    edit: jest.fn(),
    permissionOverwrites: {
      cache: new Map([["everyone", { deny: { has: () => true } }]]),
      edit: jest.fn(),
    },
  };
  const { client, guild } = clientWith([existing]);
  const resolve = createChannelResolver({
    client,
    guildId: "guild",
  });
  const event = {
    repository: "eliware/app",
    privateRepository: true,
    packageJson: {
      description: "Private app",
    },
  };
  await expect(resolve(event)).resolves.toBe("channel-1");
  await expect(resolve(event)).resolves.toBe("channel-1");
  expect(guild.channels.fetch).toHaveBeenCalledTimes(2);
  expect(existing.permissionOverwrites.edit).toHaveBeenCalled();
  expect(existing.edit).toHaveBeenCalled();
});
test("shares a channel when repository names normalize to the same name", async () => {
  const shared = {
    id: "shared-channel",
    name: channelName("eliware/a.b"),
    type: GUILD_ANNOUNCEMENT,
    edit: jest.fn(),
    permissionOverwrites: {
      cache: new Map(),
      edit: jest.fn(),
    },
  };
  const { client, guild, created } = clientWith([shared]);
  const resolve = createChannelResolver({
    client,
    guildId: "guild",
  });
  await expect(
    resolve({
      repository: "eliware/a.b",
    }),
  ).resolves.toBe("shared-channel");
  await expect(
    resolve({
      repository: "other-owner/a_b",
    }),
  ).resolves.toBe("shared-channel");
  expect(guild.channels.fetch).toHaveBeenCalledTimes(2);
  expect(created).toHaveLength(0);
});
test("creates public and private repository channels", async () => {
  const publicClient = clientWith();
  await expect(
    createChannelResolver({
      client: publicClient.client,
      guildId: "guild",
    })({
      repository: "eliware/public",
      packageJson: {
        description: "Public app",
        keywords: ["web"],
      },
    }),
  ).resolves.toBe("new-0");
  expect(publicClient.created).toHaveLength(1);
  const privateClient = clientWith();
  await createChannelResolver({
    client: privateClient.client,
    guildId: "guild",
  })({
    repository: "eliware/private",
    privateRepository: true,
  });
  expect(privateClient.created).toHaveLength(1);
});
test("rejects a channel without overwrite support", async () => {
  const { client } = clientWith([
    {
      id: "channel",
      name: channelName("eliware/plain"),
      type: 5,
    },
  ]);
  await expect(
    createChannelResolver({
      client,
      guildId: "guild",
    })({
      repository: "eliware/plain",
    }),
  ).rejects.toThrow("Repository channel visibility cannot be verified");
});
test("requires a valid repository and Discord client", () => {
  expect(() => createChannelResolver()).toThrow();
  const { client } = clientWith();
  const resolve = createChannelResolver({
    client,
    guildId: "guild",
  });
  return expect(
    resolve({
      repository: "invalid",
    }),
  ).rejects.toThrow();
});
test("uses default channel resolver options", async () => {
  const { client } = clientWith([
    {
      name: channelName("eliware/app"),
      type: 5,
      permissionOverwrites: {
        cache: new Map(),
        edit: jest.fn(),
      },
    },
  ]);
  const resolve = createChannelResolver({
    client,
    guildId: "guild",
  });
  await expect(
    resolve({
      repository: "eliware/app",
    }),
  ).resolves.toBeUndefined();
  await expect(resolve()).rejects.toThrow("Repository is required");
});
