# Configuration guide

@eliware/knit reads runtime settings from environment variables. It reads trusted SSH targets from `targets.yaml`. It reads each push workflow from `.knit/deploy.yaml` at the webhook commit. Do not put runtime secrets or private keys in a repository.

## Environment variables

| Name                        | Required      | Default                                          | Purpose                                                                                                   |
| --------------------------- | ------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `GITHUB_WEBHOOK_SECRET`     | Yes           | None                                             | Checks the GitHub signature.                                                                              |
| `GITHUB_READ_TOKEN`         | No            | None                                             | Reads private repository files and raises the GitHub API limit. Grant read access to repository contents. |
| `DISCORD_TOKEN`             | As a pair     | None                                             | Starts the Discord bot.                                                                                   |
| `DISCORD_CLIENT_ID`         | As a pair     | None                                             | Identifies the Discord application.                                                                       |
| `KNIT_CONFIG_PATH`          | No            | `repos` under the current directory              | Selects the target configuration directory.                                                               |
| `KNIT_TARGETS_PATH`         | No            | `targets.yaml` under the configuration directory | Selects the target inventory file. This value overrides `KNIT_CONFIG_PATH`.                               |
| `PORT`                      | No            | `1100`                                           | Selects the HTTP listener endpoint.                                                                       |
| `MYSQL_HOST`                | Yes           | None                                             | Selects the MariaDB host.                                                                                 |
| `MYSQL_PORT`                | No            | `3306`                                           | Selects the MariaDB port.                                                                                 |
| `MYSQL_USER`                | Yes           | None                                             | Selects the database user.                                                                                |
| `MYSQL_PASSWORD`            | Yes           | None                                             | Supplies the database password.                                                                           |
| `MYSQL_DATABASE`            | Yes           | None                                             | Selects the database.                                                                                     |
| `MYSQL_SSL`                 | In production | `false`                                          | Enables verified TLS.                                                                                     |
| `NODE_ENV`                  | No            | None                                             | Set `production` to require `MYSQL_SSL=true`.                                                             |
| `MYSQL_TLS_CA_FILE`         | No            | None                                             | Selects a trusted CA file.                                                                                |
| `KNIT_SESSION_SECRET`       | Yes           | None                                             | Signs cookies and encrypts stored web sessions. Use 48 random bytes encoded as base64url.                 |
| `KNIT_LOG_RETENTION_DAYS`   | No            | `30`                                             | Sets how many days @eliware/knit keeps run history.                                                       |
| `KNIT_MAX_RUN_OUTPUT_BYTES` | No            | `67108864`                                       | Limits stored command output for each run.                                                                |
| `KNIT_SNOWFLAKE_WORKER_ID`  | Yes           | None                                             | Sets the run ID worker value from 0 to 31.                                                                |
| `KNIT_SNOWFLAKE_PROCESS_ID` | Yes           | None                                             | Sets the run ID process value from 0 to 31. Use a unique pair for each active @eliware/knit process.      |
| `KNIT_API_TOKEN`            | No            | None                                             | Allows bearer token access for API and CLI clients.                                                       |
| `KNIT_API_URL`              | No            | `http://127.0.0.1:1100`                          | Selects the CLI API URL. Use HTTPS for remote URLs.                                                       |
| `KNIT_ENV_PATH`             | No            | `/eliware/knit/.env`                             | Selects the environment file that the CLI reads.                                                          |
| `KNIT_TRUST_PROXY`          | No            | `false`                                          | Enables trust in forwarded headers.                                                                       |
| `ELID_ISSUER_URL`           | Yes           | None                                             | Sets the elid issuer URL. Use `https://auth.eliware.org`.                                                 |
| `ELID_CLIENT_ID`            | Yes           | None                                             | Identifies the registered @eliware/knit client.                                                           |
| `ELID_CLIENT_SECRET`        | Yes           | None                                             | Authenticates @eliware/knit with the elid issuer.                                                         |
| `ELID_ALLOWED_SUBJECT`      | Yes           | None                                             | Restricts dashboard access to one elid subject.                                                           |
| `ELID_REDIRECT_URI`         | Yes           | None                                             | Sets the registered callback URL. Use `https://knit.eliware.org/auth/callback`.                           |
| `ELID_SCOPES`               | No            | `openid profile`                                 | Sets the requested elid scopes.                                                                           |
| `ELID_RESOURCE`             | No            | None                                             | Selects the resource for the elid client.                                                                 |

By default, @eliware/knit ignores forwarded headers. If you use a proxy, prevent direct access to the server. Configure the proxy to replace all forwarding headers from clients. Only then set `KNIT_TRUST_PROXY=true`.

Keep both Discord values unset to disable Discord notices. Set both values to enable Discord. @eliware/knit stops at startup if only one value exists.

The target inventory remains required when Discord is off. Set a read token when GitHub must read a private repository. @eliware/knit can read public repositories without a token, subject to the GitHub API limit.

Use this example with placeholder values. Replace each required value in your secret store.
Keep optional values unset when you do not use them.

```dotenv
GITHUB_WEBHOOK_SECRET=replace-with-a-random-secret
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=knit
MYSQL_PASSWORD=
MYSQL_DATABASE=knit
KNIT_SESSION_SECRET=replace-with-a-64-character-base64url-secret
KNIT_SNOWFLAKE_WORKER_ID=1
KNIT_SNOWFLAKE_PROCESS_ID=1
ELID_ISSUER_URL=https://auth.eliware.org
ELID_CLIENT_ID=knit
ELID_CLIENT_SECRET=replace-with-the-client-secret
ELID_ALLOWED_SUBJECT=replace-with-the-allowed-elid-subject
ELID_REDIRECT_URI=https://knit.eliware.org/auth/callback
# Optional: GITHUB_READ_TOKEN=replace-with-a-read-only-token
# Optional: DISCORD_TOKEN=replace-with-a-bot-token
# Optional: DISCORD_CLIENT_ID=replace-with-the-application-id
# Optional: KNIT_CONFIG_PATH=./repos
# Optional: KNIT_TARGETS_PATH=./repos/targets.yaml
# Optional: PORT=1100
# Optional: KNIT_API_TOKEN=replace-with-a-long-random-token
# Optional: KNIT_API_URL=http://127.0.0.1:1100
# Optional: KNIT_ENV_PATH=/eliware/knit/.env
# Optional: KNIT_TRUST_PROXY=false
# Optional: ELID_RESOURCE=https://api.example.org
# Optional: KNIT_LOG_RETENTION_DAYS=30
# Optional: KNIT_MAX_RUN_OUTPUT_BYTES=67108864
```

Do not commit filled values. Use the container or host secret store for production values.

Create the `knit` database in MariaDB 12.3.4, then apply [`schema.sql`](../schema.sql) with `mysql -D knit < schema.sql`. @eliware/knit checks for schema version 1 at startup. Set the connection variables above. For production, set `MYSQL_SSL=true`. @eliware/knit requires verified TLS in production.

Set `MYSQL_TLS_CA_FILE` to the trusted CA file when your database uses a private certificate authority.

@eliware/knit stores run data, redacted command output, and encrypted elid sessions in MariaDB. It hashes session IDs before storage. Set `KNIT_SESSION_SECRET` to 48 random bytes encoded as base64url. Create a value with `node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(48).toString('base64url'))"`. Keep a copy of the secret in the runtime secret store because @eliware/knit cannot read existing sessions after the secret changes.

@eliware/knit prunes run history at startup according to `KNIT_LOG_RETENTION_DAYS`. It caps stored command output for each run according to `KNIT_MAX_RUN_OUTPUT_BYTES`. When a run exceeds that cap, @eliware/knit marks the run as failed. If a command result exceeds the cap, @eliware/knit skips later deployments despite `stopOnError: false`. It stores an omission message only when the remaining limit allows it.

## Migrate database settings

If you use `MYSQL_URL`, set `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE` from the connection details.

Set `MYSQL_SSL=true` for production. Use a trusted CA file and set `MYSQL_TLS_CA_FILE` if the server uses a private certificate authority.

## Target inventory

Create `repos/targets.yaml`, or set `KNIT_TARGETS_PATH` to a different file. @eliware/knit requires a `guildId` and at least one target with or without Discord notices.
Each target requires `host`, `user`, `identity`, `knownHosts`, and `hostCa` values. Use absolute paths for SSH files. `allowedCwdRoot` limits the working directory. `allowedRepositories` limits the repositories that can use the target.

Use a YAML list of full repository names for `allowedRepositories`. @eliware/knit rejects invalid lists at startup. An empty list denies access to every repository.

```yaml
guildId: "000000000000000000"
targets:
  production:
    host: "host.example.invalid"
    user: "deploy"
    identity: "/run/secrets/eliware/ssh/id_rsa"
    knownHosts: "/run/secrets/eliware/ssh/known_hosts"
    hostCa: "/run/secrets/eliware/ssh/eliware_host_ca_ed25519.pub"
    allowedCwdRoot: "/opt/services"
    allowedRepositories:
      - "owner/repository"
```

Replace each example value. For Docker Compose, put the SSH files in `~/.ssh` with the names in `docker-compose.yml`.
For `docker run`, attach the files to the container paths in this example. Keep private keys outside Git.
Use a trusted host CA and known-hosts file. Configure the target to accept the user and key.

Set `allowedCwdRoot` to the smallest safe root.

@eliware/knit checks target fields and verifies that SSH files are readable regular files before it opens network connections. A missing inventory, invalid YAML, missing guild ID, incomplete target, or unusable SSH path stops startup. Correct each path and start @eliware/knit again.

For container startup instructions, read [Start @eliware/knit from a container](usage.md#start-eliwareknit-from-a-container) in the usage guide.

## Repository workflow

Commit `.knit/deploy.yaml` to each repository. Use version `1`. Set an absolute `cwd`. Keep it under `allowedCwdRoot` when the target sets that value. Name an existing target. Add one or more commands.

```yaml
version: 1
on:
  push:
    deployments:
      - target: production
        cwd: /opt/services/example
        timeoutMs: 300000
        commands:
          - git pull
          - npm ci
          - npm test
```

@eliware/knit runs deployments and commands in order. A nonzero command result fails that deployment. @eliware/knit stops after the first failed deployment by default. Set `stopOnError: false` to run later deployments after a failure.
@eliware/knit does not retry a failed webhook request. @eliware/knit ignores a repeated webhook ID after it queues that request.

Push logs show the repository, ref, GitHub webhook ID, stage, and elapsed time. Command logs show the command, exit code, and elapsed time.
@eliware/knit redacts detected credentials in command logs and Discord notices.
@eliware/knit does not include raw SSH error output in Discord notices.

Set `stopOnError: false` on the push action to continue to later deployments after a failure. The default value stops later deployments after the first failure.

Set `timeoutMs` to a value from `1` to `300000` milliseconds. The timeout applies to each remote command. Use a script with its own overall deadline for longer work.

If you configure `tags`, select one key, `v` or `v*`. @eliware/knit rejects workflows that specify both keys. Both keys match tags in the `vMAJOR.MINOR.PATCH` format. A matching tag push runs its configured deployments in order and sends a notice with the results. Use an empty deployment list to send a notice without opening an SSH connection. Each tag entry must contain a valid `deployments` list because the workflow format requires one.

Use empty lists for notification-only workflows. @eliware/knit sends a notice for each matching event without opening an SSH connection.

```yaml
version: 1
on:
  push:
    deployments: []
  tags:
    v*:
      deployments: []
```

@eliware/knit validates every deployment entry under `push` and `tags`. Only the selected action requires target authorization. Unmatched tags do not select an action.

## GitHub workflow access

@eliware/knit reads `.knit/deploy.yaml` at the webhook commit SHA. It also reads `package.json` at that commit when the file exists. @eliware/knit checks the GitHub Contents response and file digest.
Set `GITHUB_READ_TOKEN` when GitHub must read private repository contents. Grant read access to repository contents only.

## Discord setup

Create a Discord application and bot. Invite the bot to the guild named by `guildId`.
Copy the bot token and application ID into the runtime secret store. Set both `DISCORD_TOKEN` and `DISCORD_CLIENT_ID`.

Grant the bot the `Administrator` permission. The bot can access all channels. Do not add the bot to channel allowlists.

Enable the `Guilds` intent only.

@eliware/knit uses the required `guildId` from the target inventory. It does not read message content or member lists.

@eliware/knit uses the lowercased repository name after the owner slash as the channel name. It keeps letters, numbers, and hyphens, and drops unsupported characters without replacement text. Repositories with the same normalized name and visibility share a channel. @eliware/knit reuses a matching announcement channel with the same visibility or creates one. It sets permissions from repository visibility and sets the topic from package metadata before it posts. A normalized repository name longer than 100 characters cannot be used.
