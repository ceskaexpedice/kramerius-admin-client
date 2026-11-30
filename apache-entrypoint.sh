#!/bin/sh
set -eu

rendered_vhosts="/usr/local/apache2/conf/vhosts-rendered"
mkdir -p "$rendered_vhosts"
rm -f "$rendered_vhosts"/*.conf

if [ -d /usr/local/apache2/conf/vhosts ]; then
    for template in /usr/local/apache2/conf/vhosts/*.conf; do
        [ -f "$template" ] || continue
        envsubst '${VHOST_ADMINCLIENT_NAME}' < "$template" > "$rendered_vhosts/$(basename "$template")"
    done
fi

exec "$@"
