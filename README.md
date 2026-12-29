# [![eliware.org](https://eliware.org/logos/brand.png)](https://discord.gg/M6aTR9eTwN)

## @eliware/knit [![License](https://img.shields.io/github/license/eliware/knit)](https://github.com/eliware/knit/blob/main/LICENSE) [![CI](https://github.com/eliware/knit/actions/workflows/ci.yaml/badge.svg)](https://github.com/eliware/knit/actions/workflows/ci.yaml)

Validates GitHub webhooks, runs SSH deployments, stores redacted logs in SQL, and offers an authenticated API, a dashboard, CLI, and Discord visibility sync.

## Table of Contents

- [Features](#features)
- [Requirements](#requirements)
- [Setup](#setup)
- [Usage](#usage)
- [Development](#development)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Security](#security)
- [Configuration](#configuration)
- [Commands](#commands)
- [Exit codes](#exit-codes)
- [Events](#events)
- [Intents and permissions](#intents-and-permissions)
- [Routes](#routes)
- [Assets](#assets)
- [Development server](#development-server)
- [Build](#build)
- [Deployment](#deployment)
- [Support](#support)
- [Links](#links)
- [License](#license)

## Features

@eliware/knit validates GitHub signatures and trusted targets. It runs repository commands through SSH and sends event results to Discord.

## Requirements

Use Node.js 26 or later, npm 12 or later, and MariaDB 12.3.4. Provide a GitHub webhook secret, a target inventory, an elid client, and a database connection. Configure Discord to enable notices.

## Setup

Run `npm ci` to install packages. Run `npm run build` to create the dashboard bundle. Set runtime values and create the target inventory as shown in the [configuration guide](docs/knit-config-guide.md). Read the [docs index](docs/README.md) for user guides.

## Usage

Run `npm start` to start @eliware/knit. Configure the GitHub webhook as described in the [usage guide](docs/usage.md). Read [release notes](RELEASE_NOTES.md) for version changes.

@eliware/knit validates targets before it connects. For a branch push, it reads `.knit/deploy.yaml` at the webhook commit and runs the configured commands. It returns HTTP 200 after it verifies and queues a valid request.

The GHCR image runs @eliware/knit. The publish workflow runs on version tags and does not set a target platform. GHCR package settings define image visibility and pull access. The publish job uses `GITHUB_TOKEN` with `packages: write`. This permission does not set pull access.

GitOps deploys the published image by immutable version tag and recorded SHA-256 digest. Image publication does not deploy @eliware/knit.

Read the [usage guide](docs/usage.md) for startup, webhook behavior, health checks, and shutdown.

## Development

Read [AGENTS.md](AGENTS.md) and the [specifications index](specs/README.md) before you change files. Keep documentation and records in this repository.

## Testing

Run `npm test` for full validation. It runs the repository checks through `eliware-test`.

## Troubleshooting

Read the [troubleshooting guide](docs/troubleshooting.md) to check startup, webhook, target, SSH, and Discord faults.

## Security

Keep secrets, credentials, private data, and runtime state out of Git. @eliware/knit verifies webhook signatures and SSH host keys before it runs commands.

## Configuration

Set `GITHUB_WEBHOOK_SECRET` at runtime. Set `GITHUB_READ_TOKEN` to read private repository contents. Set both `DISCORD_TOKEN` and `DISCORD_CLIENT_ID` to enable Discord notices.

Set `KNIT_CONFIG_PATH` or `KNIT_TARGETS_PATH` to select the target inventory. Set `PORT` to change the default port, `1100`.

Set the MySQL connection variables from the [configuration guide](docs/knit-config-guide.md#environment-variables). Set `KNIT_SESSION_SECRET` for encrypted sessions. Apply [`schema.sql`](schema.sql) to the MariaDB 12.3.4 database before startup.

Set `ELID_ISSUER_URL`, `ELID_CLIENT_ID`, `ELID_CLIENT_SECRET`, `ELID_ALLOWED_SUBJECT`, `ELID_REDIRECT_URI`, and `ELID_SCOPES` for elid sign-in. @eliware/knit allows only the configured elid subject. Set `https://knit.eliware.org/auth/callback` as the client callback URL. Store the client secret and allowed subject in the runtime secret manager.

Set `ELID_RESOURCE` when the elid provider requires a resource claim. Set `KNIT_TRUST_PROXY=true` only behind a trusted proxy that removes client forwarding headers. Set `KNIT_ENV_PATH` to select the CLI environment file.

Read the [configuration guide](docs/knit-config-guide.md) for all settings and examples.

## Commands

Run `knit-cli --help` to view CLI commands. Set `KNIT_API_TOKEN` for CLI access. Set `KNIT_API_URL` when the API does not use `http://127.0.0.1:1100`. Use HTTPS for remote API URLs. Read the [CLI guide](docs/usage.md#use-the-cli) for commands and exit codes. The Discord `/help` command explains webhook and deployment notices.

## Exit codes

| Code | Meaning                                                   |
| ---- | --------------------------------------------------------- |
| `0`  | The CLI completed a request or displayed help or version. |
| `1`  | The CLI could not complete the API request.               |
| `2`  | The CLI received an unsupported command or missing input. |

## Events

The `clientReady` event logs that the Discord client started. The `interactionCreate` event routes chat input commands and ignores other interaction types.

The `/help` command explains webhook and deployment notices and links to setup guides.

For GitHub push events, @eliware/knit runs configured branch deployments and sends a result notice. Matching version tags run configured deployments and send a result notice. Empty tag deployment lists send a notice without opening an SSH connection. @eliware/knit also sends specialized notices for release, workflow, pull request, issue, and deployment events when GitHub sends them.

### Notification-only workflows

Use empty deployment lists to send Discord notices without SSH commands.

```yaml
version: 1
on:
  push:
    deployments: []
  tags:
    v*:
      deployments: []
```

## Intents and permissions

@eliware/knit uses only the `Guilds` intent. Grant the bot the `Administrator` permission so it can access all channels. Do not add the bot to channel allowlists.

## Routes

@eliware/knit provides the run dashboard at `/`. It provides `/health` for readiness and `POST /webhooks/github` for GitHub webhooks. The health route returns HTTP 503 when MariaDB is unavailable. Authenticated API routes list runs, show run details, and read step logs. elid sign-in protects dashboard data.

## Assets

Store dashboard source code in `src/frontend/`. Store shared code in `src/shared/`. Store server code in `src/backend/`, CLI code in `src/cli/`, and Discord code in `src/discord/`. Store generated bundles in `dist/`. Do not commit generated bundles.

## Development server

Run `npm start` to start @eliware/knit on port `1100`. Set `PORT` to select a different port.

## Build

Run `npm run build` to create the dashboard bundle in `dist/`.

## Deployment

The GHCR workflow publishes the image for version tags. Use the immutable version tag and recorded SHA-256 digest in GitOps. Image publication does not deploy @eliware/knit.

## Support

For help, questions, or to chat with the author and community, visit:

[![Discord](https://eliware.org/logos/discord_96.png)](https://discord.gg/M6aTR9eTwN)[![eliware.org](https://eliware.org/logos/eliware_96.png)](https://discord.gg/M6aTR9eTwN)

**[eliware.org on Discord](https://discord.gg/M6aTR9eTwN)**

## Links

- [Home Page](https://eliware.org)
- [GitHub Org](https://github.com/eliware)
- [GitHub Repo](https://github.com/eliware/knit)
- [Bug Reports](https://github.com/eliware/knit/issues)
- [Discord](https://discord.gg/M6aTR9eTwN)

## License

[MIT © eliware](LICENSE)
