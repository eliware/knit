# Release Notes

## 26.0.0 — 2026-12-26

### Changed

- Update @eliware/common and @eliware/discord to 26.0.0.
- Update @eliware/elid-client and @eliware/ssh-client to 26.0.0.
- Update @eliware/test to 26.0.0.
- Update inquirer, webpack, and webpack-cli to their latest versions.
- Make @eliware/knit command entry points executable.
- Use lowercase names for eliware projects in reader-facing text.
- Run configured deployments for matching version tags and include their results in notices.

## 25.0.0 — 2026-12-23

### Changed

- Update eliware runtime dependencies to 25.0.1 and the test harness to 25.0.0.
- Allow notification-only workflows with empty deployment lists.
- Configure @eliware/knit to send notices for pushes and version tags.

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

- @eliware/knit excludes query parameters from HTTP error logs.

## 19.2.0 — 2026-12-17

### Changed

- @eliware/knit updates shared eliware dependencies and the test harness.
- @eliware/knit uses scoped glob and minimatch versions in the test harness.

### Security

- @eliware/knit rejects target inventories with invalid repository allowlists.

## 19.0.1 — 2026-12-16

### Changed

- @eliware/knit updates Fastify, Inquirer, MySQL, and Puppeteer dependencies.

### Security

- @eliware/knit keeps public and private repository announcements in separate Discord channels.

### Fixed

- @eliware/knit reports workflow lookup failures as failed runs for tag events.
- @eliware/knit records unmatched tags and events without repository names as ignored.
- @eliware/knit allows webhook redelivery when the pending queue is full.
- @eliware/knit rejects run ID worker and process values outside the range 0 to 31.

### Breaking changes

- GitHub webhooks use `POST /webhooks/github`. @eliware/knit reserves `/` for the dashboard.

### Migration

- Update the GitHub payload URL and routing rules using the [webhook migration guide](docs/usage.md#migrate-the-webhook-url).
- Confirm that the GitHub ping returns HTTP 200 after the change.

## 19.0.0 — 2026-12-13

### Added

- @eliware/knit provides an authenticated dashboard for deployment run history, step results, and stored output.
- @eliware/knit stores run history and encrypted elid web sessions in MariaDB.
- @eliware/knit provides a CLI to list runs, inspect a run, and read or follow its logs.
- The container image builds and serves the dashboard bundle.

### Changed

- @eliware/knit requires MariaDB 12.3.4 and Node.js 26 or later.
- @eliware/knit listens on port 1100 by default.
- @eliware/knit returns HTTP 503 from `/health` when MariaDB is unavailable.
- @eliware/knit requires HTTPS for remote CLI API requests with a bearer token.

### Breaking changes

- @eliware/knit removes the `knit.service` systemd unit and the Docker entrypoint. Start @eliware/knit with the container command or run `npm start` under a process manager.
- The default HTTP port changes from 3456 to 1100. Update host and container port mappings when upgrading.

### Migration

- Before startup, create the MariaDB database, apply `schema.sql`, and set the required database, session, elid, and run ID settings from the configuration guide.
- Set a unique `KNIT_SNOWFLAKE_WORKER_ID` and `KNIT_SNOWFLAKE_PROCESS_ID` pair for each active @eliware/knit process. Use values from 0 through 31.

### Security

- @eliware/knit restricts dashboard sign-in to the configured elid subject and encrypts session data stored in MariaDB.
- @eliware/knit rejects deployment working directories that resolve outside the target's `allowedCwdRoot`.

## 15.2.1 — 2026-11-26

### Changed

- @eliware/knit updates its package version and lockfile to 15.2.1.
- @eliware/knit documents the v15.2.1 container image in its usage guide.
- @eliware/knit separates application middleware, push routing, Discord setup, and notification escaping into focused modules.

### Fixed

- @eliware/knit preserves ordinary punctuation in Discord embeds and converts encoded spaces.
- @eliware/knit validates and authorizes all workflow deployments before it handles an unmatched tag.
- @eliware/knit stops its idle-status timer during Discord shutdown.
- @eliware/knit limits Discord channel topics to 1,024 characters when keywords use the full limit.

## 15.2.0 — 2026-11-26

### Added

- @eliware/knit provides complete localized `/help` text and useful fallback messages for all 32 supported locales.

### Changed

- @eliware/knit updates its development and command-line dependencies.
- @eliware/knit builds its container image from the eliware CentOS 10 Node.js 26 base image.
- @eliware/knit links the configuration guide to container startup instructions.
- @eliware/knit organizes deployment, channel, event, publisher, and webhook processing into focused native ESM modules with matching tests.

### Fixed

- @eliware/knit preserves hyphens and converts encoded spaces in Discord embed text.
- @eliware/knit escapes repository-controlled names and commit messages in Discord embeds.

## 15.1.0 — 2026-11-11

### Changed

- Updated the package version and refreshed dependencies.

## 15.0.1 — 2026-10-29

### Added

- @eliware/knit returns HTTP 200 after it queues a valid signed webhook. Event work starts after the response.
- When its 1,000-task queue is full, @eliware/knit returns HTTP 503 immediately.
- @eliware/knit sends commit, repository, ref, event, and request ID values through SSH environment requests.
- @eliware/knit posts release notices in Discord announcement channels.
- @eliware/knit uses the lowercased repository name after the owner slash for its announcement channel. It keeps letters, numbers, and hyphens, and drops other characters.
- Repositories that resolve to the same channel name share a channel. @eliware/knit does not add a hash or owner name.
- @eliware/knit checks the channel list for each event. It reuses a matching announcement channel or creates one with the resolved name.
- @eliware/knit sets channel access from repository visibility and updates the topic before it posts.
- @eliware/knit adds focused source modules and matching test suites for webhook, channel, publisher, and notice rules.

### Changed

- @eliware/knit uses @eliware/test v15 and current package dependencies.
- @eliware/knit uses version 15.0.1 in package metadata, the lockfile, image examples, and repository instructions.
- @eliware/knit updates CI and GHCR publication workflows to the canonical workflow files.
- The GHCR workflow checks the version tag, pushes the image, verifies its registry digest, inspects the immutable image, and records the digest.
- @eliware/knit updates its guides, requirements, and development instructions for current application behavior.
- @eliware/knit matches release actions only for tags in the `vMAJOR.MINOR.PATCH` format. It gives unmatched tags a neutral ignored result.
- @eliware/knit requires at least one deployment in each configured action.
- @eliware/knit processes each webhook request once. It ignores duplicate request IDs and does not retry failed requests.
- @eliware/knit checks that SSH identity, known-hosts, and host CA paths point to readable files before it opens a connection.
- @eliware/knit checks repository access rules before it starts a deployment.

### Fixed

- @eliware/knit reports the same success and failure results in Discord notices and status updates.
- @eliware/knit preserves active status when webhook requests overlap or an end event has an invalid request ID.
- @eliware/knit applies Discord field and total text limits to embeds.
- @eliware/knit encodes GitHub actor names in profile links and file paths in GitHub Contents requests.
- @eliware/knit escapes repository text in Discord notices and escapes the version on the landing page.
- @eliware/knit keeps the channel topic when an event has no package metadata and preserves keywords under Discord limits.
- @eliware/knit uses the repository URL when a release notice has no repository name.
- @eliware/knit retains no more than 1,000 completed request IDs and logs idle status update errors.
- @eliware/knit passes Git paths and commit messages as separate command arguments to prevent shell interpretation.

## 12.0.1 — 2026-10-14

### Added

- @eliware/knit returns HTTP 200 after it queues a valid signed webhook. Event processing runs after the response.
- @eliware/knit sends commit, repository, ref, event, and request ID values through SSH environment requests.
- @eliware/knit cross-posts version-tagged release notices in Discord announcement channels.
- @eliware/knit adds focused source modules and matching test suites for webhook, channel, publisher, and notice rules.

### Changed

- @eliware/knit uses the repository name after the owner slash for its Discord announcement channel. It encodes punctuation and rejects names above 100 characters.
- @eliware/knit checks for an existing announcement channel on each event. It reuses a match or creates the repository name without a suffix.
- @eliware/knit sets channel access from repository visibility and sets the topic from package description and keywords before it posts.
- @eliware/knit keeps the current channel topic when an event has no package metadata. It rejects keyword text above Discord's topic limit.
- @eliware/knit runs tag deployments only when a configured tag pattern matches. It treats unmatched tags as ignored events with a neutral result.
- @eliware/knit requires at least one deployment in each configured action.
- @eliware/knit tracks pending and completed webhook requests. It ignores duplicate request IDs and does not retry failed requests.
- @eliware/knit updates the GHCR image tag to `v12.0.1` and verifies its attestation with the GitHub token.
- @eliware/knit updates `dotenv` to `18.0.8` and the package version to `12.0.1`.

### Fixed

- @eliware/knit reports the same success and failure results in webhook processing and Discord status updates.
- @eliware/knit preserves active status when requests overlap or an end event has an invalid request ID.
- @eliware/knit applies field and total text limits to Discord embeds. It limits each field to the total text limit.
- @eliware/knit encodes GitHub actor names in profile links and GitHub file paths in Contents requests.
- @eliware/knit escapes repository text in Discord notices and escapes the version on the application page.

## 12.0.0 — 2026-10-14

### Added

- Added user guides for application use, configuration, and troubleshooting.
- Added requirement specs, directive specs, and a runnable example.
- Added a localized Discord `/help` command and interaction handlers.
- Added CI and GHCR workflows for validation and image publication.
- Added image attestations and digest checks to the GHCR release workflow.

### Changed

- Updated @eliware/knit to the eliware v12 conventions and release checks.
- Organized source code and tests into focused modules and suites.
- Set the package entry point to `bin/knit.mjs` and kept launcher logic small.
- Kept release publication on GHCR. Removed npm package publication.
- Updated the deployment example to pull `main` from `/eliware/knit`.
- Clarified that @eliware/knit checks SSH files when it opens an SSH connection.
- Removed the tracked `repos/.gitkeep` placeholder. Local checkouts do not require this file.

### Fixed

- Kept webhook event names during target routing.
- Improved target validation, webhook signature checks, rate limits, and request processing.
- Returned a direct client error for malformed JSON webhook requests.
- Encoded repository path components in GitHub Contents requests.
- Escaped repository-controlled Markdown and mentions in Discord event embeds.
- Rejected stale status updates during later or anonymous work.

### Security

- Escaped repository-controlled text before @eliware/knit adds it to Discord embeds.
- Encoded repository path components before @eliware/knit requests GitHub Contents files.
