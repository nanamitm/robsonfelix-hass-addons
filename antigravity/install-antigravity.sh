#!/usr/bin/env bash
# Install the official musl build from Google's release manifest. Keep the
# previous executable until its replacement passes the checksum and smoke test.
set -euo pipefail

case "${1:-$(uname -m)}" in
    amd64|x86_64) arch=amd64 ;;
    aarch64|arm64) arch=arm64 ;;
    *) echo '[ERROR] Unsupported CPU architecture' >&2; exit 1 ;;
esac

manifest_url="https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests/linux_${arch}_musl.json"
manifest=$(curl -fsSL --retry 5 --retry-delay 2 "$manifest_url")
version=$(jq -er '.version' <<< "$manifest")
url=$(jq -er '.url' <<< "$manifest")
sha512=$(jq -er '.sha512' <<< "$manifest")

case "$url" in
    https://storage.googleapis.com/antigravity-public/*) ;;
    *) echo '[ERROR] Unexpected release URL' >&2; exit 1 ;;
esac
[[ "$sha512" =~ ^[0-9a-fA-F]{128}$ ]] || { echo '[ERROR] Invalid SHA-512 digest' >&2; exit 1; }

destination=/usr/local/bin/agy
if [ -x "$destination" ] && [ "$(timeout 20 "$destination" --version 2>/dev/null || true)" = "$version" ]; then
    echo "[INFO] Antigravity CLI $version is already installed"
    exit 0
fi

# The add-on's AppArmor profile can disallow execution from /tmp. Stage under
# /usr/local/bin so the version check exercises the same path as production.
staging=$(mktemp -d /usr/local/bin/.agy-install.XXXXXX)
trap 'rm -rf "$staging"' EXIT
curl -fsSL --retry 5 --retry-delay 2 "$url" -o "$staging/payload"
printf '%s  %s\n' "$sha512" "$staging/payload" | sha512sum -c - >/dev/null
case "$url" in
    *.tar.gz) tar -xzf "$staging/payload" -C "$staging" antigravity ;;
    *) mv "$staging/payload" "$staging/antigravity" ;;
esac
chmod +x "$staging/antigravity"
installed_version=$(timeout 20 "$staging/antigravity" --version)
if [ "$installed_version" != "$version" ]; then
    echo "[ERROR] Downloaded CLI reports $installed_version; expected $version" >&2
    exit 1
fi

# Rename within one filesystem, so startup never sees a partially written CLI.
mv -f "$staging/antigravity" "$destination"
echo "[INFO] Installed Antigravity CLI $version"
