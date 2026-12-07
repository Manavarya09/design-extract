# The designlang API server: the full Next app (live extract, motion, studio,
# PDF and billing routes) with Chromium, for api.designlang.app. Build from the
# repo root, since the website imports the engine from ../src:
#   docker build -f website/server/Dockerfile -t designlang-api .
# The Playwright image ships the Chromium build that playwright 1.61.0 expects,
# for both amd64 and the arm64 Oracle Ampere machines.
FROM mcr.microsoft.com/playwright:v1.61.0-noble

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    DATA_DIR=/data \
    PORT=3000

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY website/package.json website/package-lock.json ./website/
RUN cd website && npm ci --ignore-scripts

COPY src ./src
COPY bin ./bin
COPY website ./website
RUN cd website && npm run build

WORKDIR /app/website
EXPOSE 3000
# Liveness for the api; compose overrides it for the worker. 90 s of start
# period covers the Next boot and the warm-up.
HEALTHCHECK --interval=15s --timeout=6s --start-period=90s --retries=3 \
  CMD ["node", "server/healthcheck.mjs", "api"]
# The ops request layer around Next (request ids, JSON logs, ETags, graceful
# shutdown); see server/api-server.mjs.
CMD ["node", "server/api-server.mjs"]
