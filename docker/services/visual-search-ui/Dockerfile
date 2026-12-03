# Reimplementation of the v1.0.0 Cosmos Dataset Search React UI.
#
# Build from the repository root:
#   docker build -f docker/services/visual-search-ui/Dockerfile \
#     -t visual-search-ui:local .
#
# Runtime API/CDN URLs are optional and injected by entrypoint.sh when set,
# so no rebuild is needed when deploying to a different host. With neither set,
# nginx proxies /api/ to the visual-search backend on the same Compose network.

# build the static bundle
FROM node:20-alpine AS builder

ARG NPM_REGISTRY=""
# Keep NODE_ENV unset during build: tsc and vite are devDependencies and
# npm skips them when NODE_ENV=production.

WORKDIR /app

# Dependencies are copied first so Docker caches npm install across source edits.
COPY src/visual_search/ui/react/package.json src/visual_search/ui/react/package-lock.json* ./

RUN if [ -n "$NPM_REGISTRY" ]; then npm config set registry "$NPM_REGISTRY"; fi && \
    npm install --no-audit --no-fund

COPY src/visual_search/ui/react/ ./
RUN npm run build

# Stage 2: serve with nginx
FROM nginx:1.27-alpine

COPY --from=builder /app/dist/ /usr/share/nginx/html/dataset-search/
COPY docker/services/visual-search-ui/nginx.conf /etc/nginx/nginx.conf
COPY docker/services/visual-search-ui/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
