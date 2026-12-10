ARG BUILD_FROM
FROM ${BUILD_FROM}

LABEL org.opencontainers.image.title="Antigravity CLI for Home Assistant"
LABEL org.opencontainers.image.description="Google Antigravity CLI with web terminal and Home Assistant MCP"
LABEL org.opencontainers.image.source="https://github.com/nanamitm/robsonfelix-hass-addons"
LABEL org.opencontainers.image.licenses="MIT"

ENV LANG=C.UTF-8 LC_ALL=C.UTF-8 TERM=xterm-256color SHELL=/bin/bash

RUN apk add --no-cache \
    bash ca-certificates coreutils curl git jq ncurses nodejs openssh-client \
    ripgrep tmux vim nano && update-ca-certificates

ARG BUILD_ARCH
RUN case "${BUILD_ARCH}" in \
        amd64) TTYD_ARCH=x86_64 ;; \
        aarch64) TTYD_ARCH=aarch64 ;; \
        *) echo "Unsupported architecture: ${BUILD_ARCH}" >&2; exit 1 ;; \
    esac && \
    curl -fsSL --retry 5 --retry-delay 2 --retry-all-errors \
      "https://github.com/tsl0922/ttyd/releases/download/1.7.7/ttyd.${TTYD_ARCH}" \
      -o /usr/bin/ttyd && chmod +x /usr/bin/ttyd

COPY install-antigravity.sh /usr/local/bin/install-antigravity.sh
RUN chmod +x /usr/local/bin/install-antigravity.sh && \
    /usr/local/bin/install-antigravity.sh "${BUILD_ARCH}"

RUN pip3 install --no-cache-dir --break-system-packages hass-mcp

ARG HA_CLI_VERSION=5.2.0
RUN curl -fsSL --retry 5 --retry-delay 2 --retry-all-errors \
      "https://github.com/home-assistant/cli/releases/download/${HA_CLI_VERSION}/ha_${BUILD_ARCH}" \
      -o /usr/local/bin/ha && chmod +x /usr/local/bin/ha

RUN mkdir -p /homeassistant /homeassistant/.antigravity /root/.local/bin
COPY rootfs /
RUN chmod +x /usr/bin/antigravity-addon-start.sh /usr/local/bin/hass-mcp-addon
RUN for f in /usr/share/antigravity-addon/usage-bridge/*.js; do node --check "$f"; done

ENV HOME=/homeassistant/.antigravity
WORKDIR /homeassistant

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD curl -sf http://localhost:7681/ || exit 1

ENTRYPOINT []
CMD ["/usr/bin/antigravity-addon-start.sh"]
