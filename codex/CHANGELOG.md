# Changelog

All notable changes to this project will be documented in this file.

## [0.2.16] - 2026-12-10

### Fixed
- Prevent null, empty, or boolean numeric fields from coercing to zero in the usage bridge
- Derive Playwright Browser hostname from add-on `.slug` when Supervisor `/addons` omits `.hostname`
- Pass `-y` to `npx @playwright/mcp --version` in the Dockerfile so the package is reliably pre-cached during image builds
- Extend `HEALTHCHECK --start-period` to 300s so startup auto-updates do not mark the add-on unhealthy
- Add `package.json` (`type: module`) to the Codex usage bridge so ESM runs cleanly across Node.js versions
- Detect missed MQTT PINGRESP timeouts, bound varint remaining-length decoding, and validate CONNACK length/credentials in the usage bridge

## [0.2.15] - 2026-11-23

### Fixed
- Codex failed to start after updating to 0.171 with `(code: 14) unable to open
  database file` while migrating its state DB, because SQLite could not create
  temp files under the AppArmor profile. The add-on now sets `SQLITE_TMPDIR`
  to `$CODEX_HOME/tmp`

## [0.2.14] - 2026-11-02

### Changed
- Verify the ttyd binary against its release checksum, and fetch the web client
  source through git so its content is checked against the pinned commit
- Fail the build on an unsupported architecture instead of silently installing
  the x86_64 ttyd

## [0.2.13] - 2026-11-02

### Added
- OSC 52 clipboard in the web terminal: ttyd now serves a newer web client built
  from a pinned commit, and tmux forwards copies, so tmux copy-mode reaches the
  browser clipboard over HTTPS or localhost
- tmux passes OSC 8 hyperlinks through to the browser terminal

## [0.2.12] - 2026-11-02

### Fixed
- `terminal_theme: light` had no effect: ttyd needs `theme` as a JSON object,
  so the built-in dark theme was always used

## [0.2.11] - 2026-10-08

### Fixed
- After 0.2.10 moved Codex's package copies to `/data`, `codex` failed with
  `daemon executable not found`: Codex refuses to reinstall a missing daemon
  package while the old daemon's pid and log files remain. The start script now
  clears that stale state whenever the package is missing, which also covers
  reinstalls and restored backups

## [0.2.10] - 2026-10-08

### Fixed
- Codex's background app-server daemon copies its ~450 MB release package
  into `$CODEX_HOME/packages`, which put it in every Home Assistant backup.
  `/homeassistant/.codex/packages` is now a link to `/data/codex-packages`,
  which is also excluded from the add-on's own backups. An existing
  `packages` directory is removed on start; Codex recreates what it needs

## [0.2.9] - 2026-10-08

### Fixed
- `codex` failed with `failed to read start time for pid-managed app server`:
  Codex's background app-server daemon reads its process start time with
  `ps -p PID -o stat= -o lstart=`, which BusyBox `ps` rejects. The image now
  installs `procps-ng`, and the AppArmor profile lets it list `/proc`

## [0.2.8] - 2026-10-08

### Fixed
- `codex` failed with `Permission denied` after 0.2.7: the AppArmor profile did
  not allow executing anything under `/opt/codex`, where the Codex package is
  now installed. The profile now grants it read, execute, mmap and (for
  `auto_update_codex`) write access

## [0.2.7] - 2026-10-08

### Fixed
- `codex` failed to start with `this CLI has no complete local package` on
  Codex 0.161.0, whose TUI starts a background app-server daemon that only runs
  from a complete release package. The add-on now installs the official
  `codex-package` tarball into `/opt/codex/<version>` and links
  `/usr/local/bin/codex` to it, instead of the bare binary and helpers. The
  bundled bubblewrap, code-mode host and ripgrep come from the same package

## [0.2.6] - 2026-09-04

### Changed
- Updated the supported-architecture note now that the repository's Claude Code
  add-on also follows Home Assistant's amd64 and aarch64 support policy.

## [0.2.5] - 2026-08-25

### Changed
- Removed explicit `startup`, `boot`, and `init` values that match Home
  Assistant's defaults, and the redundant `uart` flag already covered by
  `full_access`. This clears the add-on linter's error annotations without
  changing the add-on's runtime behavior
- Updated the Python setup action to v6 so GitHub Actions no longer warns that
  its Node.js 20 runtime is deprecated

## [0.2.4] - 2026-08-25

### Fixed
- A sensor whose field the endpoint is not reporting logged
  `Invalid state message '' from 'codex/usage/state'` in the Home Assistant log
  on every poll - a warning a minute for a state the add-on is deliberately
  reporting, in a log people read to find real problems. Those fields now render
  as `None`, the payload the MQTT integration reads as "no value". The sensors
  are unavailable either way; only the noise is gone

## [0.2.3] - 2026-08-25

### Fixed
- 0.2.2 shipped an empty `config.yaml`, which took the add-on out of the store
  entirely - an add-on without a config is not an add-on the Supervisor can see.
  Installed copies kept running on 0.2.1. The file is restored unchanged from
  0.2.1 apart from the version, so 0.2.2's actual fix reaches an installed
  add-on for the first time here
- `codex/README.md` still described an absent window as showing `unknown`; since
  0.2.2 those sensors go `unavailable`

## [0.2.2] - 2026-08-25

### Fixed
- A sensor whose field the endpoint stopped reporting kept showing the last
  value it ever saw. Rendering an empty state payload makes the MQTT
  integration skip the update, so after 0.2.1 moved the weekly figures to the
  weekly sensors, the five-hour ones went on displaying the weekly numbers they
  had been given by mistake - a stale percentage that looks exactly like a
  current one. Every sensor now has its own availability template alongside the
  bridge's, so a field that is absent takes just that sensor unavailable
- The full snapshot moved from the `plan` sensor's attributes to `limit status`,
  whose value is computed rather than read and so is never absent

## [0.2.1] - 2026-08-25

### Fixed
- The five-hour sensors showed weekly figures. The usage endpoint's
  `primary_window` and `secondary_window` do not correspond to the five-hour and
  weekly limits: an account with no recent activity gets the *weekly* window as
  `primary_window` and a null `secondary_window`, so a week-long window with a
  reset six days out was being published as "5h Reset". Windows are now
  identified by their own stated length - up to a day is the short window,
  longer is the long one - and a window the endpoint does not return stays
  unknown instead of being filled with the other one's numbers
- `limit_status` was always `ok`. `rate_limit_reached_type` is null in the
  normal case, so the `limit_reached` and `allowed` booleans beside it are now
  what decide the status
- Windows listed in `additional_rate_limits` are picked up as well, whether the
  entries are windows themselves or wrappers around one

## [0.2.0] - 2026-08-25

### Added
- Codex's own rate-limit usage is now published to Home Assistant as MQTT
  sensors, on a device called `Codex Usage`: 5-hour and weekly used/remaining
  percentages, both reset times, plan, credits and limit status. It reads the
  sign-in that already exists in `$CODEX_HOME` and takes the broker details from
  the Supervisor, so there is nothing to configure - an MQTT broker and a
  `codex login` sign-in are all it needs. Turn it off with `usage_sensors`, and
  set the refresh rate with `usage_poll_seconds`
- `services: mqtt:want` in the add-on config. "want" rather than "need" because
  the add-on is a terminal first: without a broker it logs a warning and starts
  as it always did

### Notes
- The bridge only ever reads `auth.json`, never writes it. Refreshing an OAuth
  token rotates the refresh token, so refreshing behind the CLI's back could
  revoke the token it is holding and drop the user at a sign-in prompt. An
  expired token instead makes the sensors unavailable until Codex is used in the
  terminal once
- Reset times are published as absolute `timestamp` entities rather than
  preformatted strings, so Home Assistant renders them in the user's timezone
- The broker password is exported inside a subshell and never named on a command
  line, so it reaches neither the terminal's environment nor `ps`

## [0.1.4] - 2026-08-20

### Fixed
- Upgrading to 0.1.3 reported every untouched `$CODEX_HOME/AGENTS.md` as edited,
  and then never refreshed it again. Ownership is decided by comparing the file
  against a marker that 0.1.3 introduced, so a file installed by any earlier
  version matched nothing. The add-on now also compares against
  `AGENTS.md.superseded`, a list of the hashes it has shipped before

## [0.1.3] - 2026-08-20

Fixes from a code review of the add-on. Three of them share a failure mode: a
step in the entrypoint dies before `exec ttyd`, so the add-on has no web
terminal and no way to fix the cause from inside.

### Fixed
- An update that could not run replaced the working CLI anyway. `install-codex.sh`
  moved the new binary into place and only then smoke-tested it, with no
  rollback, so a broken upstream release left the add-on without a usable
  `codex` until the image was rebuilt - and, because the version file was never
  written, re-downloaded the same broken release on every start. All artifacts
  are now staged next to their targets, the new CLI has to answer `--version`
  before anything is replaced, and a failure leaves the previous install exactly
  as it was. The startup log line no longer claims to have kept a version it had
  already overwritten
- A `working_directory` that does not exist killed the entrypoint at `cd`, under
  `set -e`, before ttyd started. It now falls back to `/homeassistant` with a
  warning, early enough that the trusted-project entry uses the same corrected
  path
- `codex --version` and `codex mcp list` ran without a timeout, so a hung CLI
  stalled startup before ttyd, the failure the Claude Code add-on wrapped every
  CLI call in `timeout 30` to avoid. Both are wrapped now, matching the sandbox
  probe
- `$CODEX_HOME/AGENTS.md` was overwritten on every start. That path is where
  Codex's own docs tell users to put global instructions, so anyone following
  them lost the file on the next restart. The add-on now refreshes it only while
  it still matches the copy it installed, and otherwise says so and leaves it
  alone
- A transient failure to fetch bubblewrap or the code-mode host was frozen in
  place: the version file was written anyway, and the early-exit guard only
  checked the CLI, so no later start retried. The guard now requires all three
  binaries, and the version is recorded only when all three are installed
- Option values were interpolated into the generated TOML unescaped. A `"` or
  `\` in `working_directory`, `model` or `playwright_cdp_host` corrupted the
  whole config file, which Codex then could not read

## [0.1.2] - 2026-08-20

### Fixed
- hass-mcp reported that no Home Assistant token was configured, so Codex could
  not read entities or call services. The add-on exports `HA_URL` and `HA_TOKEN`
  into its own environment, but Codex hands an MCP server only a fixed allowlist
  - `HOME`, `LOGNAME`, `PATH`, `SHELL`, `USER`, `LANG`, `LC_ALL`, `TERM` - plus
  whatever `env_vars` names, and drops everything else
  (`create_env_for_mcp_server` in `codex-rs/rmcp-client/src/utils.rs`). The
  generated config now sets `env_vars = ["HA_URL", "HA_TOKEN"]`, which forwards
  the values from the running process and still keeps the Supervisor token out
  of every file on disk

### Changed
- When Codex does not pick up `/etc/codex/config.toml`, the startup script now
  reports it as an error instead of falling back to `codex mcp add`. That
  fallback wrote to the user config, which cannot express `env_vars`, so the
  only way to give hass-mcp its token from there would be to persist the token

## [0.1.1] - 2026-08-20

### Fixed
- Codex warned `Code Mode is unavailable because failed to spawn code-mode host
  /usr/local/bin/codex-code-mode-host` on every start. `install-codex.sh` pulled
  only the `codex` binary and bubblewrap, but Codex also expects the code-mode
  host next to its own executable - the npm package and the upstream installer
  both vendor it. It is now installed the same way, and treated as non-fatal so
  a missing asset does not break the build

## [0.1.0] - 2026-08-20

Initial release: a Codex CLI port of the Claude Code add-on.

### Added
- OpenAI Codex CLI installed from the official release channel
  (`releases.openai.com`), verified against the published SHA-256, with
  `auto_update_codex` re-running the same installer on every start
- Add-on options for `model`, `approval_policy`, `sandbox_mode` and
  `model_reasoning_effort`, rendered into `/etc/codex/config.toml` - the
  lowest-precedence config layer - so `/homeassistant/.codex/config.toml` stays
  the user's alone and always wins
- `CODEX_HOME=/homeassistant/.codex`, so sign-in, sessions and config survive
  restarts, rebuilds and reinstalls without the symlink dance the Claude Code
  add-on needs
- `AGENTS.md` describing the add-on's path mapping and log access, rewritten on
  every start; user instructions belong in `AGENTS.override.md`, which Codex
  prefers
- `/homeassistant` is registered as a trusted project, so Codex does not ask
  about the working directory on every start
- The startup log warns when a sandboxed `sandbox_mode` cannot work, instead of
  letting Codex panic on the first command it runs
- The startup script verifies that Codex really merged the generated config
  layer, and falls back to `codex mcp add` if a future release stops doing so

### Changed from the Claude Code add-on
- Architectures are amd64 and aarch64 only; Codex publishes no armv7, armhf or
  i386 Linux binaries
- The startup logic moved out of a single inline `CMD` string into
  `/usr/bin/codex-addon-start.sh`
- `install-claude.sh` is gone: its version binary-search worked around a Bun/AVX
  problem specific to Claude Code
- The Remote Control options are gone; Codex's equivalent is still hidden and
  experimental
- AppArmor grants exec under `/homeassistant/.codex`, where Codex materialises
  helper binaries, and write access to `/etc/codex`
- Aliases are `c` for `codex` and `cc` for `codex resume --last`
