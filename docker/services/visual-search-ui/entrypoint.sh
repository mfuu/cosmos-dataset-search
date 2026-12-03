#!/bin/sh
set -eu

# Inject browser-side configuration into the built index.html. The API/CDN
# URLs and the site title are runtime environment variables from docker-compose,
# so the same image works for any deployment without a rebuild. All are optional:
# when CDS_API_URL is empty the app uses the same-origin /api proxy built into
# nginx.conf, which is the default for a single-host Compose deployment. An
# empty CDS_SITE_TITLE keeps the built-in "Dataset Search" title.
INDEX=/usr/share/nginx/html/dataset-search/index.html
API="${CDS_API_URL:-}"
CDN="${CDS_CDN_URL:-}"
TITLE="${CDS_SITE_TITLE:-}"

# JSON-escape backslashes, quotes and < for safe embedding in <script>.
esc() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' -e 's/</\\u003c/g'; }
# Escape sed replacement metacharacters (| is the delimiter used below).
esc_sed() { printf '%s' "$1" | sed -e 's/[\\&|]/\\&/g'; }
# Escape the title for use as HTML text inside <title>.
esc_html() {
  printf '%s' "$1" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g' -e 's/"/\&quot;/g'
}

CONFIG="<script>window.CDS_API_URL=\"$(esc "$API")\";window.CDS_CDN_URL=\"$(esc "$CDN")\";window.CDS_SITE_TITLE=\"$(esc "$TITLE")\";</script>"
# Insert before </head>; sed with | delimiter keeps URLs with slashes intact.
sed -i "s|</head>|$(esc_sed "$CONFIG")</head>|" "$INDEX"

# Replace the static <title> as well, so the browser tab is correct before JS runs.
if [ -n "$TITLE" ]; then
  sed -i "s|<title>.*</title>|<title>$(esc_sed "$(esc_html "$TITLE")")</title>|g" "$INDEX"
fi

exec nginx -g 'daemon off;'
