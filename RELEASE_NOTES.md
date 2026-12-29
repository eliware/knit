# Release Notes

## 27.0.0 — 2026-12-29

### Breaking changes

- Matching version tags run configured deployments and report results. For notices without SSH commands, use `deployments: []`.
- If you configure tags, select `v` or `v*`. Workflows with both keys fail validation.
- @eliware/knit ignores forwarded headers by default. Before you enable `KNIT_TRUST_PROXY`, follow the [proxy instructions](docs/knit-config-guide.md#environment-variables).

### Changed

- Check target access only for the selected action. Ignore unmatched tags after workflow validation.
- Make both command entry points executable.
- Update the eliware runtime packages and @eliware/test to 27.0.0.
- Update inquirer, js-yaml, webpack, and webpack-cli.
- Standardize project names in messages, translations, and documentation.
- Clarify webhook results, deployment settings, and Discord behavior in the guides.
- Separate startup errors, database helpers, and Discord embed limits into focused modules. Expand regression tests.

### Fixed

- Return HTTP 503 when run creation fails. Return HTTP 500 for other unexpected webhook errors after signature verification.
- Record specialized event results in run history.
- Apply pagination defaults to run queries.
- Report sign-in errors without an authorization code. Reject browser sessions without a configured subject.
- Limit omission messages to the remaining output bytes. Stop later deployments when a command result exceeds the cap despite `stopOnError: false`.
- Prevent repeated shutdown signals from closing resources more than once.

### Security

- Redact SSH errors before storage and Discord errors before logging. Omit error names and codes from repository update logs.

## 25.0.0 — 2026-12-23

### Changed

- Update eliware runtime dependencies to 25.0.1 and the test harness to 25.0.0.
- Allow notification-only workflows with empty deployment lists.
- Configure Knit to send notices for pushes and version tags.

## 24.0.0 — 2026-12-21

### Changed

- Update shared eliware dependencies and the test harness to 24.0.0.

## 21.0.0 — 2026-12-19

### Changed

- Update shared eliware dependencies to 21.0.0.
- Update Fastify Cookie, js-yaml, Lighthouse, and Webpack.

### Fixed

- Enforce the run output limit for command text and stored output.
- Continue shutdown when a resource fails to close.
- Record publisher errors when the database cannot save a failed status.

## 20.1.0 — 2026-12-17

### Changed

- Replace `MYSQL_URL` with `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE`. Set `MYSQL_SSL=true` in production.

- Update shared eliware dependencies and the test harness to 20.1.0.
- Update Inquirer, Lighthouse, Puppeteer, and Webpack.

### Security

- Knit excludes query parameters from HTTP error logs.

## 19.2.0 — 2026-12-17

### Changed

- Knit updates shared eliware dependencies and the test harness.
- Knit uses scoped glob and minimatch versions in the test harness.

### Security

- Knit rejects target inventories with invalid repository allowlists.

## 19.0.1 — 2026-12-16

### Changed

- Knit updates Fastify, Inquirer, MySQL, and Puppeteer dependencies.

### Security

- Knit keeps public and private repository announcements in separate Discord channels.

### Fixed

- Knit reports workflow lookup failures as failed runs for tag events.
- Knit records unmatched tags and events without repository names as ignored.
- Knit allows webhook redelivery when the pending queue is full.
- Knit rejects run ID worker and process values outside the range 0 to 31.

### Breaking changes

- GitHub webhooks use `POST /webhooks/github`. Knit reserves `/` for the dashboard.

### Migration

- Update the GitHub payload URL and routing rules using the [webhook migration guide](docs/usage.md#migrate-the-webhook-url).
- Confirm that the GitHub ping returns HTTP 200 after the change.

## 19.0.0 — 2026-12-13

### Added

- Knit provides an authenticated dashboard for deployment run history, step results, and stored output.
- Knit stores run history and encrypted EliD web sessions in MariaDB.
- Knit provides a CLI to list runs, inspect a run, and read or follow its logs.
- The container image builds and serves the dashboard bundle.

### Changed

- Knit requires MariaDB 12.3.4 and Node.js 26 or later.
- Knit listens on port 1100 by default.
- Knit returns HTTP 503 from `/health` when MariaDB is unavailable.
- Knit requires HTTPS for remote CLI API requests with a bearer token.

### Breaking changes

- Knit removes the `knit.service` systemd unit and the Docker entrypoint. Start Knit with the container command or run `npm start` under a process manager.
- The default HTTP port changes from 3456 to 1100. Update host and container port mappings when upgrading.

### Migration

- Before startup, create the MariaDB database, apply `schema.sql`, and set the required database, session, EliD, and run ID settings from the configuration guide.
- Set a unique `KNIT_SNOWFLAKE_WORKER_ID` and `KNIT_SNOWFLAKE_PROCESS_ID` pair for each active Knit process. Use values from 0 through 31.

### Security

- Knit restricts dashboard sign-in to the configured EliD subject and encrypts session data stored in MariaDB.
- Knit rejects deployment working directories that resolve outside the target's `allowedCwdRoot`.

## 15.2.1 — 2026-11-26

### Changed

- Knit updates its package version and lockfile to 15.2.1.
- Knit documents the v15.2.1 container image in its usage guide.
- Knit separates application middleware, push routing, Discord setup, and notification escaping into focused modules.

### Fixed

- Knit preserves ordinary punctuation in Discord embeds and converts encoded spaces.
- Knit validates and authorizes all workflow deployments before it handles an unmatched tag.
- Knit stops its idle-status timer during Discord shutdown.
- Knit limits Discord channel topics to 1,024 characters when keywords use the full limit.

## 15.2.0 — 2026-11-26

### Added

- Knit provides complete localized `/help` text and useful fallback messages for all 32 supported locales.

### Changed

- Knit updates its development and command-line dependencies.
- Knit builds its container image from the eliware CentOS 10 Node.js 26 base image.
- Knit links the configuration guide to container startup instructions.
- Knit organizes deployment, channel, event, publisher, and webhook processing into focused native ESM modules with matching tests.

### Fixed

- Knit preserves hyphens and converts encoded spaces in Discord embed text.
- Knit escapes repository-controlled names and commit messages in Discord embeds.

## 15.1.0 — 2026-11-11

### Changed

- Updated the package version and refreshed dependencies.

## 15.0.1 — 2026-10-29

### Added

- Knit returns HTTP 200 after it queues a valid signed webhook. Event work starts after the response.
- When its 1,000-task queue is full, Knit returns HTTP 503 immediately.
- Knit sends commit, repository, ref, event, and request ID values through SSH environment requests.
- Knit posts release notices in Discord announcement channels.
- Knit uses the lowercased repository name after the owner slash for its announcement channel. It keeps letters, numbers, and hyphens, and drops other characters.
- Repositories that resolve to the same channel name share a channel. Knit does not add a hash or owner name.
- Knit checks the channel list for each event. It reuses a matching announcement channel or creates one with the resolved name.
- Knit sets channel access from repository visibility and updates the topic before it posts.
- Knit adds focused source modules and matching test suites for webhook, channel, publisher, and notice rules.

### Changed

- Knit uses eliware Test v15 and current package dependencies.
- Knit uses version 15.0.1 in package metadata, the lockfile, image examples, and repository instructions.
- Knit updates CI and GHCR publication workflows to the canonical workflow files.
- The GHCR workflow checks the version tag, pushes the image, verifies its registry digest, inspects the immutable image, and records the digest.
- Knit updates its guides, requirements, and development instructions for current application behavior.
- Knit matches release actions only for tags in the `vMAJOR.MINOR.PATCH` format. It gives unmatched tags a neutral ignored result.
- Knit requires at least one deployment in each configured action.
- Knit processes each webhook request once. It ignores duplicate request IDs and does not retry failed requests.
- Knit checks that SSH identity, known-hosts, and host CA paths point to readable files before it opens a connection.
- Knit checks repository access rules before it starts a deployment.

### Fixed

- Knit reports the same success and failure results in Discord notices and status updates.
- Knit preserves active status when webhook requests overlap or an end event has an invalid request ID.
- Knit applies Discord field and total text limits to embeds.
- Knit encodes GitHub actor names in profile links and file paths in GitHub Contents requests.
- Knit escapes repository text in Discord notices and escapes the version on the landing page.
- Knit keeps the channel topic when an event has no package metadata and preserves keywords under Discord limits.
- Knit uses the repository URL when a release notice has no repository name.
- Knit retains no more than 1,000 completed request IDs and logs idle status update errors.
- Knit passes Git paths and commit messages as separate command arguments to prevent shell interpretation.

## 12.0.1 — 2026-10-14

### Added

- Knit returns HTTP 200 after it queues a valid signed webhook. Event processing runs after the response.
- Knit sends commit, repository, ref, event, and request ID values through SSH environment requests.
- Knit cross-posts version-tagged release notices in Discord announcement channels.
- Knit adds focused source modules and matching test suites for webhook, channel, publisher, and notice rules.

### Changed

- Knit uses the repository name after the owner slash for its Discord announcement channel. It encodes punctuation and rejects names above 100 characters.
- Knit checks for an existing announcement channel on each event. It reuses a match or creates the repository name without a suffix.
- Knit sets channel access from repository visibility and sets the topic from package description and keywords before it posts.
- Knit keeps the current channel topic when an event has no package metadata. It rejects keyword text above Discord's topic limit.
- Knit runs tag deployments only when a configured tag pattern matches. It treats unmatched tags as ignored events with a neutral result.
- Knit requires at least one deployment in each configured action.
- Knit tracks pending and completed webhook requests. It ignores duplicate request IDs and does not retry failed requests.
- Knit updates the GHCR image tag to `v12.0.1` and verifies its attestation with the GitHub token.
- Knit updates `dotenv` to `18.0.8` and the package version to `12.0.1`.

### Fixed

- Knit reports the same success and failure results in webhook processing and Discord status updates.
- Knit preserves active status when requests overlap or an end event has an invalid request ID.
- Knit applies field and total text limits to Discord embeds. It limits each field to the total text limit.
- Knit encodes GitHub actor names in profile links and GitHub file paths in Contents requests.
- Knit escapes repository text in Discord notices and escapes the version on the application page.

## 12.0.0 — 2026-10-14

### Added

- Added user guides for application use, configuration, and troubleshooting.
- Added requirement specs, directive specs, and a runnable example.
- Added a localized Discord `/help` command and interaction handlers.
- Added CI and GHCR workflows for validation and image publication.
- Added image attestations and digest checks to the GHCR release workflow.

### Changed

- Updated Knit to the eliware v12 conventions and release checks.
- Organized source code and tests into focused modules and suites.
- Set the package entry point to `bin/knit.mjs` and kept launcher logic small.
- Kept release publication on GHCR. Removed npm package publication.
- Updated the deployment example to pull `main` from `/eliware/knit`.
- Clarified that Knit checks SSH files when it opens an SSH connection.
- Removed the tracked `repos/.gitkeep` placeholder. Local checkouts do not require this file.

### Fixed

- Kept webhook event names during target routing.
- Improved target validation, webhook signature checks, rate limits, and request processing.
- Returned a direct client error for malformed JSON webhook requests.
- Encoded repository path components in GitHub Contents requests.
- Escaped repository-controlled Markdown and mentions in Discord event embeds.
- Rejected stale status updates during later or anonymous work.

### Security

- Escaped repository-controlled text before Knit adds it to Discord embeds.
- Encoded repository path components before Knit requests GitHub Contents files.
