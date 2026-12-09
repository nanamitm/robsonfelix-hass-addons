# Changelog

## [1.4.3] - 2026-12-10

### Fixed
- Prevent null, empty, or invalid numeric usage and token-expiry fields from coercing to zero in the usage bridge
- Detect missed MQTT PINGRESP timeouts, bound varint remaining-length decoding, validate CONNACK length/credentials, and require `MQTT_HOST` in the usage bridge
- Add `claudecode/tests/package.json` (`type: module`) so Node.js test runs work consistently across Node 18+
- Sanitize `run_id` when building `stdin-runner.sh` log filenames to prevent path traversal or log creation failures
- Pass `RUN_DIR` and timeout as positional arguments to `setsid bash -c` and fix `abort` PGID race condition in `stdin-runner.sh`
- Write the OAuth URL file in `claude-login-url` under `umask 077` to eliminate the brief world-readable window before `chmod 600`
- Recover cleanly from a corrupted or empty `settings.json` during startup by backing it up and resetting instead of aborting before `ttyd` launches
- Strip `SUPERVISOR_TOKEN`, `HA_TOKEN`, and `HA_URL` from the usage-bridge Node.js child process and guard MQTT `jq` parsing against non-JSON Supervisor responses

## [1.4.2] - 2026-11-23

### Changed
- Synchronize upstream history while retaining this fork's Codex add-on, MQTT usage sensors, verified downloads, and native multi-architecture builds. Upstream's startup fixes and helper features were already ported in 1.4.0 and 1.4.1.
- Include upstream's guidance to use `ha-ws` instead of editing Home Assistant's `.storage` files while Core is running.

### Added
- Upstream checks for option/schema/translation consistency and Dockerfile startup-command syntax, adapted to this fork's separate entrypoint script.
- A `make test` entry point for the Claude Code helper test suite.

### Fixed
- Add missing Spanish, French, and Brazilian Portuguese labels for the MQTT usage-sensor options.

## [1.4.1] - 2026-11-21

### Added
- Port upstream's `ha-ws` command and fake-server tests for Home Assistant WebSocket API calls, including the Python extension permission required by AppArmor.

### Changed
- Share the Home Assistant host's hostname with `host_uts`, so Remote Control reports the host name instead of the add-on slug.

### Fixed
- Include the add-on version in the Claude Code installation layer's cache key, and pass it during CI builds, so version-only updates do not reuse a stale CLI.
- Extend the startup health-check grace period from 10 to 300 seconds to allow automatic CLI updates to finish without a restart loop.

## [1.4.0] - 2026-11-14

Ported from upstream (robsonfelix/robsonfelix-hass-addons 1.2.66-1.2.76).

### Added
- Headless runs from Home Assistant automations through `hassio.addon_stdin`: one task at a time, `{"abort": true}` to kill the active run, and `claudecode_runner_ready` / `claudecode_run_started` / `claudecode_run_finished` / `claudecode_run_rejected` events. New options `default_task_model`, `default_task_allowed_tools` and `task_max_runtime_minutes`.
- `remote_control_server` starts `claude remote-control` in a background tmux session (`tmux attach -t rc`) when the add-on boots, with `remote_control_permission_mode` for its sessions. Requires `enable_remote_control`.
- `auto_launch_claude` (`off` / `new` / `continue`) starts Claude Code when the terminal opens and drops to a shell when it exits. With Remote Control on, the `c` and `cc` aliases and the auto-launch pass `--remote-control`.
- `extra_npm_packages` installs npm packages (such as custom MCP servers) at every start into `/homeassistant/.claudecode/npm-global`, which survives rebuilds and is on `PATH`.
- `claude-login-url` saves the OAuth login URL from the tmux session to `/homeassistant/claude-login-url.txt`, for when the link cannot be clicked.
- `/homeassistant/.claudecode/CLAUDE.user.md` holds your own instructions: the add-on creates it empty, never changes it, and the regenerated `CLAUDE.md` imports it.

### Changed
- The add-on's `CLAUDE.md` ships as a static file instead of being written by the startup script.
- `@playwright/mcp` is installed into `/opt/playwright-mcp` instead of the npx cache, and the npm cache is no longer baked into the image.

### Fixed
- The Playwright Browser hostname is resolved each time the MCP server starts, from the add-on slug. It was looked up once at boot from a field the Supervisor's add-on list does not return, so it always fell back to `playwright-browser`, and a browser add-on installed later was never found.

## [1.3.13] - 2026-11-02

### Changed
- Verify the ttyd binary against its release checksum, and fetch the web client source through git so its content is checked against the pinned commit.
- Fail the build on an unsupported architecture instead of silently installing the x86_64 ttyd; remove the leftover `armv7`, `armhf` and `i386` branches.
- Point the image's source label at this repository.

## [1.3.12] - 2026-11-02

### Added
- OSC 52 clipboard in the web terminal: ttyd now serves a newer web client built from a pinned commit, and tmux forwards copies, so tmux copy-mode and the CLI's "press `c` to copy" reach the browser clipboard over HTTPS or localhost.
- tmux passes OSC 8 hyperlinks through, so clicking any row of the wrapped `/login` URL opens the complete link, on plain HTTP too.

## [1.3.11] - 2026-11-02

### Added
- Install `poppler-utils`, so Claude Code's `Read` tool can open PDF files.

### Fixed
- `terminal_theme: light` had no effect: ttyd needs `theme` as a JSON object, so the built-in dark theme was always used.
- Run the AVX check only on x86, so ARM hosts no longer get a false warning on every boot.
- `auto_update_claude` now installs only when the registry has a different version, is skipped on CPUs without AVX, and rolls back to the version that was running rather than the build-time one.
- The startup log and the usage bridge report the installed Claude Code version instead of the build-time one.

## [1.3.10] - 2026-09-05

- Wait at least one hour after HTTP 429; preserve longer Retry-After deadlines and exponential backoff across restarts.
- Extend unchanged usage polling to at least 600 seconds after six unchanged responses, without shortening configured intervals or cooldowns.
- Expose API status, next allowed request time, and polling interval as independent MQTT diagnostic sensors.

## [1.3.9] - 2026-09-05

- Move startup commands into a shell script to prevent Dockerfile quoting from breaking startup.
- Validate the Claude Code entrypoint in CI and during image builds.

## [1.3.8] - 2026-09-05

- Persist exponential backoff and Retry-After deadlines after usage API HTTP 429 responses.
- Keep usage sensors offline during cooldown when no fresh StatusLine data is available.
- Add regression tests for cooldown persistence, recovery, and sensor availability.

## [1.3.7] - 2026-09-05

- Persist the last usage API attempt and enforce the configured polling interval across restarts.

## [1.3.6] - 2026-09-05

- Prevent usage bridge restarts when StatusLine reports only one rate-limit window.

## [1.3.5] - 2026-09-05

- Remove obsolete `Glob(...)` permission entries that Claude Code warns about.
- Honor the configured `working_directory`, with a safe `/homeassistant` fallback.

## [1.3.4] - 2026-09-05

- Bump release to ensure Supervisor refreshes the startup quoting fix.

## [1.3.3] - 2026-09-05

### Fixed
- Correctly escape the statusLine setup command in the add-on startup shell.

## [1.3.2] - 2026-09-05

### Added
- Capture Claude Code's official `rate_limits` from the statusLine when
  available, prefer it over the OAuth usage API, and keep reset sensors online
  during short API authentication failures.

## [1.3.1] - 2026-09-04

### Changed
- Removed explicit `startup`, `boot`, and `init` values that match Home
  Assistant defaults, along with the redundant `uart` flag already covered by
  `full_access`.
- Removed the deprecated `armv7`, `armhf`, and `i386` architectures, which Home
  Assistant no longer supports as of 2025.12.

## [1.3.0] - 2026-09-04

### Added
- Publish Claude session, weekly, Sonnet, and extra-usage data through MQTT Discovery using the Claude Code sign-in already stored by the add-on.

### Fixed
- Normalize reset timestamps to the nearest minute so Anthropic's one-second API jitter does not create spurious Home Assistant state changes.

All notable changes to this project will be documented in this file.

## [1.2.65] - 2026-07-08

### Security
- The Supervisor token is no longer written to `settings.json`. `update_mcp_token()` in `.bashrc` wrote `$SUPERVISOR_TOKEN` into `/homeassistant/.claudecode/settings.json` on every `c`/`cc`, persisting a live credential into the HA config directory — which is included in every backup. The key was also dead: `hass-mcp` reads `HA_TOKEN` from the environment, which the add-on already exports, and never reads `HASS_TOKEN`. The function is removed and any previously persisted token is scrubbed once on startup
- The token was also interpolated unescaped into a `jq` filter string; removing the function eliminates that too
- AppArmor now grants write access only to `/usr/local/bin/**` and `/usr/local/lib/node_modules/**` — the two subtrees npm needs — instead of all of `/usr/local/**`

### Fixed
- Add-on failed to start on hosts whose CPU lacks AVX (#24). Claude Code 2.1.113 replaced the JavaScript entrypoint with a Bun-compiled native binary, and Bun's JavaScriptCore requires AVX. On a VM exposing the generic `kvm64` CPU model, every `claude` invocation hangs — including `claude --version` (see anthropics/claude-code#19981, #50270). The hang blocked the startup chain at `claude mcp remove`, so `ttyd` never bound port 7681 and the add-on stayed unhealthy with a near-empty log

  Fix this at the hypervisor: set the VM's CPU type to `host` (Proxmox) or enable host CPU passthrough, then stop and start the VM. Verify with `grep -o -m1 avx2 /proc/cpuinfo`. Versions <= 2.1.112 still run without AVX because they execute as JavaScript under Node.

- `auto_update_claude` never worked (#22). AppArmor granted `/usr/local/** ixr`, so npm's global prefix was not writable and `npm -g` failed with `EACCES` on rename even as root. The cause is AppArmor, not a read-only OverlayFS layer, and `2>/dev/null` hid the error on every boot
- Build failed with `dockerfile parse error: unknown instruction: set` (#19). The `.tmux.conf` and `.bashrc` heredocs (`RUN cat > file << 'EOF'`) need BuildKit plus a `# syntax=docker/dockerfile:1.4` directive; they are now plain `COPY` of files under `rootfs/`, which every builder supports
- Build aborted on a transient DNS failure while downloading the Home Assistant CLI, `curl` exit 6 (#23). The `ha` and `ttyd` downloads now retry (`--retry 5 --retry-delay 2 --retry-all-errors`)
- Build failed on armv7/armhf/i386 with a 404: the Home Assistant CLI publishes only `amd64` and `aarch64` binaries. Those arches now skip the CLI with a warning instead of failing the build
- `settings.json` is bootstrapped with `{}` when missing, so the pre-authorized tool list is actually applied on fresh installs instead of the `jq` merge failing silently
- Turning off `enable_mcp` or `session_persistence` had no effect. Both were read with `jq -r '.option // true'`, and jq's `//` falls back on `false` as well as `null`, so a disabled option resolved back to `true`. Both now use an explicit null check

### Added
- `install-claude.sh`: resolves the newest Claude Code release that passes a `claude --version` smoke test. Takes `latest` when `latest` works, binary-searches for the newest working release when it does not, and fails the build if none do. No version is hardcoded, so an AVX-less host still gets a working add-on (2.1.112) while an AVX host gets the current release
- Startup health gate: if the CLI does not respond within 30s, MCP setup is skipped and the terminal starts anyway, so a broken CLI no longer presents as "add-on won't start"
- Automatic rollback to the build-verified version when `auto_update_claude` installs a release that cannot run
- Startup warns when the CPU lacks AVX and explains the hypervisor fix
- Persistent tmux overrides (#25). `/root/.tmux.conf` now ends with `source-file -q /homeassistant/.claudecode/tmux.conf`, so anything you put in that file survives restarts, rebuilds and reinstalls and takes precedence over the shipped defaults. For example, `echo 'set -g mouse off' > /homeassistant/.claudecode/tmux.conf` to get native copy/paste while keeping tmux

### Changed
- The unpinned `npm install -g @anthropic-ai/claude-code` is replaced by the resolver above; a rebuild can no longer silently swap in a release that does not run
- Home Assistant CLI pinned to 5.2.0 instead of tracking `latest`
- `claude mcp` calls are wrapped in `timeout`; a hang can no longer block startup (`|| true` guards non-zero exits, not hangs)
- Startup no longer discards npm's stderr with `2>/dev/null`

## [1.2.64] - 2026-06-28

### Added
- New `enable_remote_control` option to automatically start Claude Code with Remote Control enabled for every session, allowing the session to be viewed and steered from claude.ai/code or the Claude mobile app
- New `remote_control_session_prefix` option to set the prefix for auto-generated Remote Control session names (via `CLAUDE_REMOTE_CONTROL_SESSION_NAME_PREFIX`), defaults to "HomeAssistant"
- French translation (fr) for Claude Code add-on configuration

## [1.2.63] - 2026-02-23

### Fixed
- Build failure due to `/usr/local/bin/mcp` conflict between hass-mcp (pip) and @playwright/mcp (npm)
- Switched from `npm install -g @playwright/mcp` to npx cache approach (pre-cache during build, `npx --no-install` at runtime)

### Changed
- Playwright Browser add-on: added aarch64 (ARM64) architecture support

## [1.2.62] - 2026-01-26

### Fixed
- MCP token now auto-updates when starting Claude via `c` or `cc` aliases
- Fixes "HTTP error: 500" when SUPERVISOR_TOKEN changes after addon restart

## [1.2.61] - 2026-01-16

### Added
- Full hardware access (`full_access: true`) for Docker socket mounting

## [1.2.60] - 2026-01-16

### Added
- Docker CLI (`docker` command) to use the Docker API

## [1.2.59] - 2026-01-16

### Added
- Docker API access (`docker_api: true`)

## [1.2.58] - 2026-01-16

### Added
- UART/serial port access (`uart: true`)

## [1.2.57] - 2026-01-16

### Added
- `socat` for bidirectional data transfer between channels

## [1.2.56] - 2026-01-16

### Added
- `pyserial` Python library for serial port communication

## [1.2.55] - 2026-01-16

### Fixed
- Removed `unrar` package (not available in Alpine 3.21)
- Use `7z x file.rar` instead for RAR extraction

## [1.2.54] - 2026-01-16

### Added
- Archive tools: `p7zip` for 7-Zip and RAR archives (use `7z` command)
- Modbus tools: `mbpoll` command line Modbus master, `pymodbus` Python library
- Useful for industrial automation and device communication tasks

## [1.2.53] - 2026-01-15

### Added
- Auto-detect Playwright Browser hostname using Supervisor API
- No need to manually configure `playwright_cdp_host` anymore
- Finds any add-on with slug ending in `playwright-browser`

## [1.2.52] - 2026-01-15

### Fixed
- Changed Playwright CDP endpoint from `ws://` to `http://` protocol
- Playwright auto-discovers the WebSocket path via `/json/version`
- Fixes 404 Not Found error when connecting to Chrome CDP

## [1.2.51] - 2026-01-15

### Added
- Configurable `playwright_cdp_host` option for custom Playwright Browser hostname
- Useful when default hostname doesn't resolve (e.g., use `1016f397-playwright-browser`)

## [1.2.50] - 2026-01-15

### Fixed
- Playwright MCP CDP endpoint hostname corrected to `playwright-browser` (was `local-playwright-browser`)
- Fixes "ENOTFOUND local-playwright-browser" connection error

## [1.2.49] - 2026-01-15

### Added
- GitHub CLI (`gh`) for GitHub operations (PRs, issues, repos, etc.)

## [1.2.48] - 2026-01-15

### Changed
- Playwright MCP now connects to external "Playwright Browser" add-on via CDP
- Removed Chromium from this add-on (keeps image small ~100MB vs ~2GB)
- Alpine + Chromium sandbox issues resolved by using separate Ubuntu-based add-on

### Note
- Requires "Playwright Browser" add-on to be installed and running for browser automation

## [1.2.47] - 2026-01-15

### Fixed
- Created `/usr/local/bin/chromium-wrapper` script that always passes `--no-sandbox`
- Playwright MCP config now points to wrapper script
- Should resolve EACCES and sandbox errors when running as root

## [1.2.46] - 2026-01-15

### Fixed
- Playwright MCP now uses config file with system Chromium
- Added `--no-sandbox` and `--disable-dev-shm-usage` flags for container compatibility
- Uses `/usr/bin/chromium-browser` instead of downloaded Chromium

## [1.2.45] - 2026-01-15

### Fixed
- MCP servers now configured at user scope (`-s user`) instead of project scope
- MCPs are now globally available regardless of working directory

## [1.2.44] - 2026-01-14

### Added
- Playwright MCP server for browser automation (opt-in via `enable_playwright_mcp`)
- Headless Chromium browser pre-installed
- Allows Claude to navigate web pages, fill forms, click elements, and take screenshots

## [1.2.43] - 2026-01-14

### Changed
- Upgraded `hassio_role` from `homeassistant` to `manager`
- Enables access to other add-ons' logs via `ha addons logs <slug>`

## [1.2.42] - 2026-01-14

### Added
- `hassio_role: homeassistant` permission for reading core logs
- Fixes 403 error when using `ha core logs`

## [1.2.41] - 2026-01-14

### Added
- Installed Home Assistant CLI (`ha` command) in the container
- `ha core logs`, `ha core restart`, etc. now available

## [1.2.40] - 2026-01-14

### Fixed
- Updated log commands in CLAUDE.md (`ha` CLI not available in add-on containers)
- Now uses `/homeassistant/home-assistant.log` and Supervisor API

## [1.2.39] - 2026-01-14

### Added
- CLAUDE.md now includes Home Assistant logging instructions
  - Log levels explanation (debug, info, warning, error)
  - Commands to read and filter logs
  - How to enable debug logging for integrations

## [1.2.38] - 2026-01-14

### Added
- Pre-authorized read-only hass-mcp tools (no confirmation needed):
  - `get_version`, `get_entity`, `list_entities`, `search_entities_tool`
  - `domain_summary_tool`, `list_automations`, `get_history`, `get_error_log`
- Pre-authorized file read operations:
  - `Read`, `Glob`, `Grep` for `/homeassistant/**`, `/config/**`, `/share/**`, `/media/**`
- Write operations still require confirmation: `entity_action`, `call_service_tool`, `restart_ha`

## [1.2.37] - 2026-01-14

### Added
- Auto-generated `~/.claude/CLAUDE.md` with path mapping instructions
- Claude Code now knows `/config` → `/homeassistant` translation

## [1.2.36] - 2026-01-14

### Fixed
- Restored config reading for font size, theme, and session persistence
- ttyd now applies terminal_font_size, terminal_theme, and session_persistence settings

## [1.2.35] - 2026-01-14

### Added
- Symlink `/config` → `/homeassistant` for HA path compatibility (reverted in 1.2.36)

## [1.2.34] - 2026-01-14

### Added
- Auto-update Claude Code option (`auto_update_claude`) - checks for updates on startup
- Keeps Claude Code current without requiring add-on version bumps

## [1.2.33] - 2026-01-14

### Added
- Brazilian Portuguese translation (pt-BR)
- Spanish translation (es)

## [1.2.32] - 2026-01-14

### Fixed
- Added .profile to source .bashrc (tmux login shells need this for aliases)

## [1.2.31] - 2026-01-14

### Fixed
- Version bump to force rebuild (1.2.30 may have been cached before alias fix)

## [1.2.30] - 2026-01-14

### Changed
- Reorganized documentation: DOCS.md renamed to README.md
- Simplified root README.md
- Added Quick Start and Requirements sections

### Fixed
- Added .bashrc with aliases (`c`, `cc`, `ha-config`, `ha-logs`) - they were documented but not working

### Removed
- Deleted unused run.sh (Dockerfile CMD has everything inline)

## [1.2.29] - 2026-01-14

### Fixed
- hass-mcp expects `HA_URL` not `HA_HOST`

## [1.2.28] - 2026-01-14

### Changed
- Export HA_TOKEN/HA_HOST as environment variables instead of baking into MCP config
- hass-mcp now reads token from inherited environment (cleaner approach)

## [1.2.27] - 2026-01-14

### Fixed
- hass-mcp expects `HA_TOKEN` and `HA_HOST` (not `HASS_TOKEN`/`HASS_HOST`)

## [1.2.26] - 2026-01-14

### Fixed
- MCP now configured using `claude mcp add-json` command (proper Claude Code API)
- Previous settings.json approach was not recognized by Claude Code

### Documentation
- Added detailed copy/paste instructions for tmux mode (Ctrl+Shift to select, Shift+Insert to paste)

## [1.2.25] - 2026-01-14

### Fixed
- MCP configuration was never created - hass-mcp integration now works
- Added MCP setup to Dockerfile CMD (run.sh was not being executed)
- `/mcp` command now shows Home Assistant MCP server when `enable_mcp: true`

## [1.2.24] - 2026-01-14

### Added
- Improved tmux mouse wheel scrolling support
- Disable alternate screen buffer for better scrollback (`smcup@:rmcup@`)
- Mouse wheel bindings for scrolling in tmux copy mode

### Note
- Mouse scrolling now enabled; use middle-click or Shift+Insert to paste

## [1.2.23] - 2026-01-14

### Added
- Configure tmux with 20,000 line scrollback buffer (`history-limit`)
- Use `Ctrl+b [` then arrow keys/Page Up/Down to scroll in tmux

## [1.2.22] - 2026-01-14

### Added
- Increased terminal scrollback buffer to 20,000 lines (xterm.js)

## [1.2.21] - 2026-01-14

### Reverted
- Removed tmux mouse mode (breaks paste functionality)

### Documentation
- Added section explaining scrolling and session persistence trade-offs

## [1.2.20] - 2026-01-14

### Fixed
- Persist /root/.claude.json file (stores theme/onboarding state)
- Enable tmux mouse support for scroll wheel (`set -g mouse on`)

## [1.2.19] - 2026-01-14

### Fixed
- Store Claude Code data in /homeassistant/.claudecode (truly persistent)
- Survives addon uninstall/reinstall/rebuild
- Symlink ~/.claude and ~/.config/claude-code to HA config directory

## [1.2.18] - 2026-01-14

### Changed
- Sidebar icon changed to mdi:brain

### Fixed
- Persist both ~/.claude and ~/.config/claude-code directories
- Ensures all Claude Code auth and config survives restarts

## [1.2.17] - 2026-01-14

### Fixed
- Persist Claude Code authentication across restarts
- Symlink /root/.claude to /data/claude for persistent storage
- Restored config reading for font size, theme, and session persistence

## [1.2.16] - 2026-01-14

### Fixed
- Restored config reading for font size, theme, and session persistence
- ttyd now applies terminal_font_size, terminal_theme, and session_persistence settings

## [1.2.15] - 2026-01-14

### Fixed
- Refined AppArmor profile with focused permissions for HA config access
- Added dac_read_search capability for directory listing
- Full access to /homeassistant, /share, /media, /config directories
- Read-only access to system files, SSL, backups

## [1.2.14] - 2026-01-14

### Fixed
- Add /etc/** read permissions to AppArmor profile
- Fixes "bash: /etc/profile: Permission denied" error

## [1.2.13] - 2026-01-14

### Fixed
- Add PTY permissions to AppArmor profile (sys_tty_config, /dev/ptmx, /dev/pts/*)
- Fixes "pty_spawn: Permission denied" error when spawning terminal

## [1.2.12] - 2026-01-14

### Fixed
- Use static ttyd binary from GitHub releases instead of Alpine package
- Fixes "failed to load evlib_uv" libwebsockets error

## [1.2.11] - 2026-01-14

### Changed
- Simplified startup: run ttyd directly in CMD without script file
- Minimal configuration for debugging startup issues

## [1.2.10] - 2026-01-14

### Fixed
- Create run.sh inline via heredoc to avoid file permission issues

## [1.2.9] - 2026-01-14

### Fixed
- Add .gitattributes to enforce LF line endings for shell scripts
- Force Docker cache bust for permission fixes

## [1.2.8] - 2026-01-14

### Changed
- Use Docker's tini init system (`init: true`) instead of s6-overlay
- Simplified entrypoint configuration

## [1.2.7] - 2026-01-14

### Fixed
- Use bash instead of bashio in s6-overlay run script
- Add chmod +x /init to fix permission issues

## [1.2.6] - 2026-01-14

### Changed
- Properly configure s6-overlay v3 service structure
- Add service files in /etc/s6-overlay/s6-rc.d/ttyd

## [1.2.5] - 2026-01-14

### Changed
- Attempted switch to pure Alpine base image (reverted due to HA format requirements)

## [1.2.4] - 2026-01-14

### Fixed
- Set `init: false` for s6-overlay v3 compatibility

## [1.2.3] - 2026-01-14

### Fixed
- Force bash entrypoint to bypass s6-overlay init issues

## [1.2.2] - 2026-01-14

### Fixed
- Remove s6-overlay dependency, use plain bash with jq
- Fixes "/init: Permission denied" startup error

## [1.2.1] - 2026-01-14

### Fixed
- Corrected hass-mcp package name (was homeassistant-mcp)
- Upgraded to Python 3.13 base image for hass-mcp compatibility

## [1.2.0] - 2026-01-14

### Changed
- **Security improvement**: Removed API key from add-on config - Claude Code now handles authentication itself
- Simplified Dockerfile - use Alpine's ttyd package instead of architecture-specific downloads
- Removed model selection from config (Claude Code manages this)

### Fixed
- Docker build failure due to BUILD_ARCH variable not being passed correctly

## [1.1.0] - 2026-01-14

### Added
- Model selection option (sonnet, opus, haiku)
- Terminal font size configuration (10-24px)
- Terminal theme selection (dark/light)
- Session persistence using tmux
- s6-overlay service definitions for better process management
- Shell aliases and shortcuts (c, cc, ha-config, ha-logs)
- Welcome banner with configuration info
- Health check for container monitoring

### Changed
- Upgraded to Python 3.12 Alpine base image
- Improved architecture-specific ttyd binary installation
- Enhanced run.sh with better configuration handling
- Better error messages and validation

### Fixed
- Proper ingress base path handling

## [1.0.0] - 2026-01-14

### Added
- Initial release
- Web terminal interface using ttyd
- Claude Code integration via npm package
- Home Assistant MCP server integration for entity/service access
- Read-write access to Home Assistant configuration
- Multi-architecture support (amd64, aarch64, armv7, armhf, i386)
- Ingress support for seamless sidebar integration
