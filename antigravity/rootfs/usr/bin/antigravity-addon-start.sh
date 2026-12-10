#!/usr/bin/env bash
set -euo pipefail

OPTIONS=/data/options.json
export HOME=/homeassistant/.antigravity
export SHELL=/bin/bash

opt() { jq -r "$1" "$OPTIONS"; }

ENABLE_MCP=$(opt 'if .enable_mcp == null then true else .enable_mcp end')
FONT_SIZE=$(opt '.terminal_font_size // 14')
THEME=$(opt '.terminal_theme // "dark"')
WORKDIR=$(opt '.working_directory // "/homeassistant"')
SESSION_PERSIST=$(opt 'if .session_persistence == null then true else .session_persistence end')
AUTO_UPDATE=$(opt '.auto_update_antigravity // false')
USAGE_SENSORS=$(opt 'if .usage_sensors == null then true else .usage_sensors end')
USAGE_POLL=$(opt '.usage_poll_seconds // 300')

if [ ! -d "$WORKDIR" ]; then
    echo "[WARN] working_directory $WORKDIR does not exist; using /homeassistant"
    WORKDIR=/homeassistant
fi

mkdir -p "$HOME/.gemini/config"
chmod 700 "$HOME" "$HOME/.gemini" "$HOME/.gemini/config"
if [ "$AUTO_UPDATE" = "true" ]; then
    /usr/local/bin/install-antigravity.sh "$(uname -m)" || \
        echo '[WARN] Antigravity update failed; keeping the installed version'
fi
AGY_VERSION=$(timeout 20 agy --version 2>/dev/null || echo '(not responding)')
echo "[INFO] Antigravity CLI $AGY_VERSION"

# Preserve the rest of the user's MCP configuration across add-on restarts.
# The entry has a dedicated name, and the Supervisor token is supplied at
# launch through the wrapper rather than persisted in this JSON file.
MCP_CONFIG="$HOME/.gemini/config/mcp_config.json"
MCP_TEMP=$(mktemp "$HOME/.gemini/config/.mcp_config.XXXXXX")
if [ -f "$MCP_CONFIG" ]; then
    if ! jq -e 'type == "object" and (.mcpServers == null or (.mcpServers | type == "object"))' \
        "$MCP_CONFIG" >/dev/null; then
        echo "[ERROR] Invalid MCP configuration: $MCP_CONFIG" >&2
        exit 1
    fi
    SOURCE_CONFIG="$MCP_CONFIG"
else
    printf '{}\n' > "$MCP_TEMP"
    SOURCE_CONFIG="$MCP_TEMP"
fi
if [ "$ENABLE_MCP" = "true" ]; then
    jq '(.mcpServers //= {}) | .mcpServers["homeassistant-addon"] = {"command":"/usr/local/bin/hass-mcp-addon"}' \
        "$SOURCE_CONFIG" > "${MCP_TEMP}.next"
    echo '[INFO] Home Assistant MCP server configured'
else
    jq 'del(.mcpServers["homeassistant-addon"])' "$SOURCE_CONFIG" > "${MCP_TEMP}.next"
    echo '[INFO] Home Assistant MCP server disabled'
fi
chmod 600 "${MCP_TEMP}.next"
mv -f "${MCP_TEMP}.next" "$MCP_CONFIG"
rm -f "$MCP_TEMP"

start_usage_bridge() {
    local service host port ssl username password
    service=$(curl -fsS -H "Authorization: Bearer $SUPERVISOR_TOKEN" \
        http://supervisor/services/mqtt 2>/dev/null) || service=''
    if [ -z "$service" ]; then
        echo '[WARN] Usage sensors need an MQTT broker; start one and restart this add-on'
        return
    fi
    host=$(jq -r '.data.host // empty' <<< "$service")
    port=$(jq -r '.data.port // 1883' <<< "$service")
    ssl=$(jq -r '.data.ssl // false' <<< "$service")
    username=$(jq -r '.data.username // empty' <<< "$service")
    password=$(jq -r '.data.password // empty' <<< "$service")
    if [ -z "$host" ]; then
        echo '[WARN] MQTT service has no hostname; usage sensors are unavailable'
        return
    fi

    # Keep broker credentials in the bridge process, away from the ttyd shell.
    (
        unset SUPERVISOR_TOKEN HA_TOKEN HA_URL
        export MQTT_HOST="$host" MQTT_PORT="$port" MQTT_SSL="$ssl" \
            MQTT_USERNAME="$username" MQTT_PASSWORD="$password" \
            USAGE_POLL_SECONDS="$USAGE_POLL"
        while true; do
            node /usr/share/antigravity-addon/usage-bridge/index.js || true
            sleep 30
        done
    ) &
    echo "[INFO] Usage sensors publishing every ${USAGE_POLL}s"
}

if [ "$USAGE_SENSORS" = "true" ]; then
    start_usage_bridge
else
    echo '[INFO] Usage sensors disabled'
fi

if [ "$THEME" = "dark" ]; then
    COLORS='background=#1e1e2e,foreground=#cdd6f4,cursor=#f5e0dc'
else
    COLORS='background=#eff1f5,foreground=#4c4f69,cursor=#dc8a78'
fi

if [ "$SESSION_PERSIST" = "true" ]; then
    SHELL_CMD=(tmux new-session -A -s antigravity)
else
    SHELL_CMD=(bash --login)
fi

cd "$WORKDIR"
exec ttyd --port 7681 --writable --ping-interval 30 --max-clients 5 \
    -t "fontSize=$FONT_SIZE" \
    -t fontFamily=Monaco,Consolas,monospace \
    -t scrollback=20000 \
    -t "theme=$COLORS" \
    "${SHELL_CMD[@]}"
