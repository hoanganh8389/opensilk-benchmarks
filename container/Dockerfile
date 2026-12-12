# linux-ref: the throwaway machine of one run. Build once, start a new container for every run, delete it afterwards.
#   docker build -f container/Dockerfile --build-arg CORE_TAG=v0.8.0-beta.21 --build-arg CLAUDE_VERSION=2.1.333 -t silkbench-linux-ref .
# The agent runs as `node` (the CLI refuses bypassPermissions as root). No mount of the host except one catalogue file (read-only) and one empty output folder.
FROM node:24.15.0-bookworm AS core
ARG CORE_TAG
RUN corepack enable && git clone -q --depth 1 --branch "$CORE_TAG" https://github.com/hoanganh8389/open-silk.git /core \
 && cd /core && pnpm install --frozen-lockfile && pnpm build && rm -rf .git

FROM node:24.15.0-bookworm
ARG CLAUDE_VERSION
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-common ca-certificates && /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y >/dev/null && apt-get install -y --no-install-recommends postgresql-16 && rm -rf /var/lib/apt/lists/* \
 && corepack enable && npm install -g "@anthropic-ai/claude-code@${CLAUDE_VERSION}"
COPY --from=core --chown=node:node /core /opt/core
# the harness without results/: a run never sees another run
COPY --chown=node:node package.json METHODOLOGY.md /opt/bench/
COPY --chown=node:node tools /opt/bench/tools
COPY --chown=node:node experiments /opt/bench/experiments
COPY --chown=node:node tasks /opt/bench/tasks
COPY --chown=node:node results/schema.json /opt/bench/results/schema.json
COPY container/entry.sh container/verify.sh /
# the agent must not find the holdout checks
RUN mkdir /root/holdout && cd /opt/bench/tasks && for f in */holdout.mjs; do mkdir -p "/root/holdout/$(dirname "$f")" && mv "$f" "/root/holdout/$f"; done && chmod 700 /root /root/holdout
RUN mkdir -p /run-out /lab && chown node:node /run-out /lab
ENTRYPOINT ["bash", "/entry.sh"]
