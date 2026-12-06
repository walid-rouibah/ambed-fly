#!/usr/bin/env bash

set -Eeuo pipefail

EXTENSION_UUID="ambed-fly@walid"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
INSTALL_DIR="${HOME}/.local/share/gnome-shell/extensions/${EXTENSION_UUID}"

if ! command -v glib-compile-schemas >/dev/null 2>&1; then
    printf '%s\n' \
        "Error: glib-compile-schemas is missing." \
        "Install the GLib tools package for your Linux distribution, then retry." >&2
    exit 1
fi

for file in extension.js creature.js fly.js ladybug.js util.js prefs.js metadata.json \
    schemas/org.gnome.shell.extensions.ambed-fly.gschema.xml \
    assets/fly_frame assets/ladybugs_1 assets/ladybugs_2; do
    if [[ ! -e "${SCRIPT_DIR}/${file}" ]]; then
        printf 'Error: Required project file not found: %s\n' "$file" >&2
        exit 1
    fi
done

mkdir -p "${INSTALL_DIR}/assets" "${INSTALL_DIR}/schemas"

for file in extension.js creature.js fly.js ladybug.js util.js prefs.js metadata.json; do
    install -m 644 "${SCRIPT_DIR}/${file}" "${INSTALL_DIR}/${file}"
done

cp -a "${SCRIPT_DIR}/assets/fly_frame" \
    "${SCRIPT_DIR}/assets/ladybugs_1" \
    "${SCRIPT_DIR}/assets/ladybugs_2" \
    "${INSTALL_DIR}/assets/"

install -m 644 \
    "${SCRIPT_DIR}/schemas/org.gnome.shell.extensions.ambed-fly.gschema.xml" \
    "${INSTALL_DIR}/schemas/org.gnome.shell.extensions.ambed-fly.gschema.xml"

glib-compile-schemas --strict "${INSTALL_DIR}/schemas"

printf '\nAmbed Fly was installed successfully.\nLocation: %s\n' "$INSTALL_DIR"
printf 'Log out of GNOME and log back in, then enable Ambed Fly in the Extensions app.\n'
