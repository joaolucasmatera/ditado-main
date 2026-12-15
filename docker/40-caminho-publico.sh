#!/bin/sh
set -eu

base=${DITADO_PUBLIC_BASE:-/}
if ! printf '%s\n' "$base" | grep -Eq '^/([A-Za-z0-9_-]+/)*$'; then
    echo 'DITADO_PUBLIC_BASE deve começar e terminar com / e conter apenas segmentos simples.' >&2
    exit 1
fi

index=/usr/share/nginx/html/index.html
grep -q '<base href="' "$index"
sed -i "s|<base href=\"[^\"]*\">|<base href=\"$base\">|" "$index"

# O Nginx padrão também serve o endereço de ensaio usado no Lightsail.
if [ "$base" = / ]; then
    sed 's|<base href="/">|<base href="/pt-br/projeto/ditado/">|' "$index" \
        > /usr/share/nginx/html/unirio-index.html
fi
