# Antigravity CLI for Home Assistant

Run [Google Antigravity CLI](https://antigravity.google/docs/getting-started/?tab=cli)
from the Home Assistant sidebar. The terminal starts in `/homeassistant`, the
Home Assistant configuration directory inside this add-on.

## Requirements

- Home Assistant OS or Supervised on amd64 or aarch64
- A Google account eligible for Antigravity CLI, or another supported CLI
  authentication method

## Start

1. Install and start the **Antigravity CLI** add-on.
2. Open its Web UI and run `agy`.
3. Follow the sign-in URL shown in the terminal and finish the first-run setup.

The add-on keeps CLI settings, credentials and sessions under
`/homeassistant/.antigravity`. This directory is included in Home Assistant
backups; keep those backups private. The CLI writes its own state under
`/homeassistant/.antigravity/.gemini`.

## Home Assistant access

`enable_mcp` registers a `homeassistant-addon` MCP server using `hass-mcp`.
Ask Antigravity to list entities or call a Home Assistant service after signing
in. The MCP configuration is at
`/homeassistant/.antigravity/.gemini/config/mcp_config.json`; the Supervisor
token is not written to it. The add-on manages only the `homeassistant-addon`
entry and preserves other configured MCP servers.

The terminal also includes the `ha` command. For example, run `ha core check`
before restarting Home Assistant after a configuration change.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `enable_mcp` | `true` | Connect Antigravity to Home Assistant MCP |
| `terminal_font_size` | `14` | Web terminal font size |
| `terminal_theme` | `dark` | Web terminal colors |
| `working_directory` | `/homeassistant` | Initial terminal directory |
| `session_persistence` | `true` | Keep the terminal session in tmux across browser reconnects |
| `auto_update_antigravity` | `false` | Check Google's release manifest and update the CLI on add-on startup |
| `usage_sensors` | `true` | Publish model quota sensors through MQTT Discovery |
| `usage_poll_seconds` | `300` | Seconds between quota checks |

The add-on installs Google's musl build from the official release manifest.
An update verifies the published SHA-512 checksum and starts the new binary
before replacing the old one. This option controls the add-on's startup check;
Antigravity CLI may also update itself during normal use.

## Usage and quota sensors

Run `agy usage` in the terminal for an immediate quota report. With a configured
MQTT broker and `usage_sensors` enabled, the add-on also publishes Home Assistant
sensors for each model group's five-hour and weekly quotas: used percentage,
remaining percentage, and reset time when provided. The add-on checks every five
minutes by default. A diagnostic sensor reports whether fresh usage data is
available. Sensors become unavailable if the CLI cannot fetch a fresh report.

The implementation was informed by
[Antigravity Usage Checker](https://github.com/tungcorn/antigravity-usage-checker),
which monitors quota from the IDE's local language server. This add-on runs the
CLI without that server, so it uses Google's documented
[`agy usage --json`](https://antigravity.google/docs/cli/commands/usage/)
command instead. The bridge does not read or copy OAuth tokens. Usage reporting
requires a signed-in Antigravity account; `agy usage` does not support Gemini
API key sign-in. A Mosquitto broker or another MQTT broker must be configured in
Home Assistant for the sensors to appear.

## Troubleshooting

- If the CLI is not signed in, run `agy` in the web terminal and complete the
  displayed authentication steps.
- If the Home Assistant MCP server is unavailable, run `agy mcp list` and check
  the add-on log. Restart the add-on after changing `enable_mcp`.
- A nonexistent `working_directory` falls back to `/homeassistant` and logs a
  warning.

See [Google's CLI documentation](https://antigravity.google/docs/getting-started/?tab=cli)
for model and authentication options.
