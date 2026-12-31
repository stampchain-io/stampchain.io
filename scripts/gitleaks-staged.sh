#!/bin/sh
# Pre-commit secret scan of staged changes with a pinned gitleaks release.
# Downloads the official release once (checksum verified) into the user
# cache. If it cannot be installed, it warns and lets the commit through;
# the Secret Scan CI job still checks every pull request.
set -u

VERSION=8.30.1
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) ASSET=linux_x64; SHA=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb ;;
  Linux-aarch64|Linux-arm64) ASSET=linux_arm64; SHA=e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080 ;;
  Darwin-x86_64) ASSET=darwin_x64; SHA=dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709 ;;
  Darwin-arm64) ASSET=darwin_arm64; SHA=b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5 ;;
  *) echo "gitleaks: no pinned build for $(uname -s)-$(uname -m); skipping local secret scan" >&2; exit 0 ;;
esac

DIR="${XDG_CACHE_HOME:-$HOME/.cache}/stampchain-gitleaks/$VERSION"
BIN="$DIR/gitleaks"

sha256() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | cut -d' ' -f1
  else shasum -a 256 "$1" | cut -d' ' -f1; fi
}

if [ ! -x "$BIN" ]; then
  mkdir -p "$DIR" || exit 0
  TMP="$(mktemp "${TMPDIR:-/tmp}/gitleaks.XXXXXX")" || exit 0
  URL="https://github.com/gitleaks/gitleaks/releases/download/v$VERSION/gitleaks_${VERSION}_${ASSET}.tar.gz"
  if ! curl -sSfL --connect-timeout 10 --max-time 60 -o "$TMP" "$URL"; then
    rm -f "$TMP"
    echo "gitleaks: download failed; skipping local secret scan" >&2
    exit 0
  fi
  if [ "$(sha256 "$TMP")" != "$SHA" ]; then
    rm -f "$TMP"
    echo "gitleaks: checksum mismatch for the downloaded release; not using it" >&2
    exit 0
  fi
  if ! { tar -xzf "$TMP" -C "$DIR" gitleaks && chmod +x "$BIN"; }; then
    rm -f "$TMP" "$BIN"
    echo "gitleaks: could not unpack the release; skipping local secret scan" >&2
    exit 0
  fi
  rm -f "$TMP"
fi

exec "$BIN" git --staged --redact --no-banner .
