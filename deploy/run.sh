#!/bin/sh
# Run a script of the app on the data that rak keeps in DATA_DIR. For the accounts, on the server:
#   sudo rak run filmsvus -- ./deploy/run.sh scripts/user.ts list
set -eu

export DB_PATH="$DATA_DIR/films.db" POSTERS_DIR="$DATA_DIR/posters"

# The app would create an empty database instead of failing.
[ -s "$DB_PATH" ] || { echo "$DB_PATH is missing: copy the data first" >&2; exit 1; }

exec ./.node/bin/node "$@"
