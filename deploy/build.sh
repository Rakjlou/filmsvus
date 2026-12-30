#!/bin/sh
# Prepare a release for rak: Node in .node/, the dependencies, then the interface in dist/.
set -eu

version=$(tr -d '[:space:]' < .node-version)
case "$(uname -m)" in
    x86_64) arch=x64 ;;
    aarch64) arch=arm64 ;;
    *) echo "unsupported architecture: $(uname -m)" >&2; exit 1 ;;
esac

# rak deletes the temporary files of the build.
archive=node-v$version-linux-$arch.tar.gz
cd /tmp
curl -fsSL --retry 3 -O "https://nodejs.org/dist/v$version/$archive"
curl -fsSL --retry 3 -O "https://nodejs.org/dist/v$version/SHASUMS256.txt"
grep " $archive\$" SHASUMS256.txt | sha256sum -c -
cd "$OLDPWD"

mkdir .node
tar -xzf "/tmp/$archive" -C .node --strip-components=1 --exclude='*/include'
PATH=$PWD/.node/bin:$PATH
export PATH npm_config_cache=/tmp/npm

npm ci --no-audit --no-fund
node_modules/.bin/vite build --config vite.config.ts
# Vite and TypeScript are only needed to build.
npm prune --omit=dev --no-audit --no-fund
