# @eliware/knit usage

@eliware/knit accepts signed GitHub webhook requests. It reads trusted target settings at startup. It reads each repository workflow at the commit in a push event. It runs approved commands through SSH and sends results to Discord when Discord is enabled.

## Requirements

- Use Node.js 26 or later.
- Use npm 12 or later.
- Use MariaDB 12.3.4 for run history and web sessions.
- Provide a GitHub webhook secret.
- Provide the MariaDB connection variables and a session secret.
- Create a @eliware/knit client at `https://auth.eliware.org`.
- Provide a valid target inventory.
- Allow outbound network access to GitHub and each SSH target.
- Configure Discord to receive Discord notices.
- Configure an SSH server to accept the @eliware/knit environment variables in this guide.

## Start @eliware/knit from a checkout

1. Install Node.js 26 or later.
2. Clone this repository.
3. Run `npm ci` in the repository directory.
4. Create the `knit` MariaDB database and apply [`schema.sql`](../schema.sql).
5. Create the target inventory. Read the [configuration guide](knit-config-guide.md).
6. Set the required values in the runtime environment. Read the [configuration guide](knit-config-guide.md).
7. Set both Discord variables or keep both unset.
8. Run `npm run build` to create the dashboard bundle.
9. Run `npm start`.

@eliware/knit listens on TCP port `1100` by default. Set `PORT` to select a different port. Keep the process active so it can accept webhook requests.

## Start @eliware/knit from a container

Use the GHCR image after release publication:

```sh
docker pull ghcr.io/eliware/knit:${KNIT_VERSION}
docker run --rm -p 1100:1100 \
  --env GITHUB_WEBHOOK_SECRET \
  --env MYSQL_HOST --env MYSQL_PORT --env MYSQL_USER --env MYSQL_PASSWORD --env MYSQL_DATABASE \
  --env MYSQL_SSL --env MYSQL_TLS_CA_FILE \
  --env KNIT_TRUST_PROXY --env ELID_SCOPES --env ELID_RESOURCE \
  --env KNIT_API_TOKEN \
  --env KNIT_SESSION_SECRET \
  --env ELID_ISSUER_URL \
  --env ELID_CLIENT_ID \
  --env ELID_CLIENT_SECRET \
  --env ELID_ALLOWED_SUBJECT \
  --env ELID_REDIRECT_URI \
  --env KNIT_SNOWFLAKE_WORKER_ID \
  --env KNIT_SNOWFLAKE_PROCESS_ID \
  --env GITHUB_READ_TOKEN \
  --env DISCORD_TOKEN \
  --env DISCORD_CLIENT_ID \
  --env KNIT_CONFIG_PATH=/config \
  --mount type=bind,src=/path/to/config,dst=/config,readonly \
  --mount type=bind,src=/path/to/ssh/id_rsa,dst=/run/secrets/eliware/ssh/id_rsa,readonly \
  --mount type=bind,src=/path/to/ssh/known_hosts,dst=/run/secrets/eliware/ssh/known_hosts,readonly \
  --mount type=bind,src=/path/to/ssh/eliware_host_ca_ed25519.pub,dst=/run/secrets/eliware/ssh/eliware_host_ca_ed25519.pub,readonly \
  ghcr.io/eliware/knit:${KNIT_VERSION}
```

Replace each source path with a host file or directory. Put `targets.yaml` in `/path/to/config`. Use the container paths in that file. Apply `schema.sql` to MariaDB before startup. Set secrets in your container secret store. Do not put secret values in shell history.

The image uses production settings. Set `MYSQL_SSL=true` as described in the [configuration guide](knit-config-guide.md#environment-variables). Set `KNIT_API_TOKEN` for CLI access.

The image uses Node.js 26 and listens on TCP port `1100` by default. Set `KNIT_VERSION` to a published version. The image runs @eliware/knit. It does not deploy @eliware/knit.
Use GitOps to deploy the image by its immutable version tag and recorded digest.

## Configure the GitHub webhook

1. Open the repository webhook settings in GitHub.
2. Set the payload URL to `https://HOST/webhooks/github` with your public host name.
3. Select `application/json` as the content type.
4. Set the same secret as `GITHUB_WEBHOOK_SECRET`.
5. Subscribe to the `push` event only.
6. Save the webhook.
7. Use GitHub to send a ping event.
8. Confirm that GitHub reports HTTP 200 for the ping.

@eliware/knit also has handlers for other GitHub event types. The current installation uses push events only. Subscribe to other event types only when you enable their notices.

## Check @eliware/knit status

Open `GET /health`. A healthy response contains `status` set to `ok` and the running version. @eliware/knit returns HTTP 503 when MariaDB is unavailable. Open `GET /` to view the application page. GitHub sends events to `POST /webhooks/github`.

## Deployment history

Open the dashboard at `/`. Select **Sign in with elid** and use the configured subject. Select a run to view its command steps and redacted output. Select **Refresh** to load recent runs.

@eliware/knit shows a warning when the storage limit prevents it from saving command output. A run with the `unknown` status did not complete before the @eliware/knit process stopped.

The API accepts an authenticated browser session or a bearer token. Use `GET /api/runs` to list runs. Set `limit` from 1 to 100 and `offset` to a nonnegative integer for pagination.

Use `GET /api/runs/:id` to read a run and its steps. Use `GET /api/runs/:id/logs` to read steps. Set `after` to the last step number to read newer steps.

## Migrate the webhook URL

The webhook path is a breaking change. Earlier versions accept GitHub events at `POST /`. The new version reserves `/` for the dashboard.

1. Disable the GitHub webhook during the change.
2. Deploy the new @eliware/knit version through the approved deployment process.
3. Configure the `Ingress` resource to route `/webhooks/github` to @eliware/knit.
4. Change the GitHub payload URL to `https://HOST/webhooks/github`.
5. Enable the GitHub webhook.
6. Send a ping from the GitHub webhook settings.
7. Confirm that the ping returns HTTP 200.
8. Examine missed events before you redeliver any push events.

To restore the previous version, disable the webhook first. Restore the previous @eliware/knit version and its routing rules. Restore the payload URL to `https://HOST/`. Enable the webhook after the previous route becomes active. Send a ping to verify the restored route.

@eliware/knit returns HTTP 200 after it verifies and queues a valid request. It does not wait for event processing to complete. @eliware/knit rejects a missing or invalid signature with HTTP 400. It rejects malformed JSON with HTTP 400.
If the 1,000-task pending queue is full, @eliware/knit returns HTTP 503 immediately and does not queue the request.

If @eliware/knit cannot create a run, it returns HTTP 503. Other unexpected errors after signature verification return HTTP 500.

## Event behavior

For a branch push, @eliware/knit reads `.knit/deploy.yaml` and `package.json` at the webhook commit. It runs the configured deployments in order. A nonzero command result fails the deployment. @eliware/knit stops after the first failed deployment by default.

For a matching version tag, @eliware/knit runs configured deployments and sends a result notice. An empty deployment list sends a notice without opening an SSH connection. An unmatched tag does not select a workflow action.

@eliware/knit sends specialized Discord notices for release, workflow, pull request, issue, and deployment events when GitHub sends those event types. It sends a general notice for other repository events. For events other than pushes, @eliware/knit ignores organization events without a target. Repository events with no configured target fail, except unmatched tag pushes, which receive a neutral ignored result.

@eliware/knit does not retry a failed webhook request. @eliware/knit ignores a repeated webhook ID after it queues that request. A processing failure appears in the application logs and, when configured, in Discord.

## Use the CLI

Set `KNIT_API_TOKEN` before you use the CLI. Set `KNIT_API_URL` when @eliware/knit does not use `http://127.0.0.1:1100`. Use HTTPS for remote API URLs. The CLI reads `/eliware/knit/.env` by default. Set `KNIT_ENV_PATH` to select a separate environment file.

| Command                     | Result                                     | Exit code                          |
| --------------------------- | ------------------------------------------ | ---------------------------------- |
| `knit-cli --help`           | Prints command help.                       | `0`                                |
| `knit-cli --version`        | Prints the package version.                | `0`                                |
| `knit-cli runs`             | Lists recent runs.                         | `0` on success, `1` on API failure |
| `knit-cli run ID`           | Shows one run and its steps.               | `0` on success, `1` on API failure |
| `knit-cli logs ID`          | Prints stored steps as JSON lines.         | `0` on success, `1` on API failure |
| `knit-cli logs ID --follow` | Polls until the run reaches a final state. | `0` on success, `1` on API failure |
| Any unsupported command     | Prints an error and command help.          | `2`                                |

The CLI uses `KNIT_API_TOKEN` as a bearer token. Keep that token in the runtime secret store.

## SSH environment values

@eliware/knit sends these values through SSH environment requests for each remote command:

| Name               | Value                                                        |
| ------------------ | ------------------------------------------------------------ |
| `KNIT_COMMIT_SHA`  | The 40-character commit SHA, or empty text when unavailable. |
| `KNIT_REPOSITORY`  | The full repository name, or empty text when unavailable.    |
| `KNIT_REF`         | The Git ref, or empty text when unavailable.                 |
| `KNIT_EVENT`       | The GitHub event name, or empty text when unavailable.       |
| `KNIT_DELIVERY_ID` | The GitHub webhook ID, or empty text when unavailable.       |

Configure the SSH server to accept these values with `AcceptEnv KNIT_*`. @eliware/knit sends each command without an `export` prefix.

## Discord channels and status

Use `/help` to learn how @eliware/knit verifies signed GitHub webhooks, runs approved workflows through SSH, and sends updates to Discord. The command links to setup and usage guides. @eliware/knit uses the `Guilds` intent.

@eliware/knit uses the repository name after the owner slash as the channel name. It lowercases the name and keeps only letters, numbers, and hyphens. It drops unsupported characters without replacement text and adds no hash suffix. Repositories with the same normalized name and visibility share a channel. @eliware/knit creates separate channels for public and private repositories. @eliware/knit sets channel permissions from repository visibility and sets the topic from package metadata before it posts.

The bot needs the `Administrator` permission. This permission lets the bot access all channels. Do not add the bot to channel allowlists.

The bot shows the @eliware/knit version when idle. The bot shows the repository during webhook processing and reports the result. After ten minutes without webhook events, the bot shows the version again.

## Stop @eliware/knit

Send `SIGINT` or `SIGTERM` to the process. @eliware/knit closes the HTTP server and Discord client. Use the process manager or container platform to send the signal.

## More help

Read the [configuration guide](knit-config-guide.md) to set targets and repository workflows. Read [troubleshooting](troubleshooting.md) to resolve setup and webhook faults. Read the [release notes](../RELEASE_NOTES.md) for user-visible changes.
