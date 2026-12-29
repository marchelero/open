#!/bin/sh
# Lanzador para Debian/Linux/macOS. Uso: sh open-office.sh [--demo]
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
exec node "$DIR/office.js" "$@"
