# One container for a hosted demonstration: the relayer and the web app run side by side,
# the web app on the public port and the relayer on a local port behind it. Both keep their
# files under /data, which the host mounts as a persistent volume. Test network only.
FROM node:24-slim
RUN corepack enable
WORKDIR /app

# Install dependencies first so this layer is reused while the source changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/ai/package.json packages/ai/
COPY packages/identity/package.json packages/identity/
COPY packages/relayer/package.json packages/relayer/
RUN corepack pnpm install --frozen-lockfile

# The source the two servers need, plus the deployed contract addresses.
COPY apps/web ./apps/web
COPY packages/ai ./packages/ai
COPY packages/identity ./packages/identity
COPY packages/relayer ./packages/relayer
COPY packages/contracts/deployments ./packages/contracts/deployments
COPY deploy/start.sh ./deploy/start.sh

# Public defaults for the browser bundle; the relayer's own values come from secrets.
ENV NEXT_PUBLIC_CHAIN_ID=84532
RUN cd apps/web && corepack pnpm exec next build

ENV NODE_ENV=production
EXPOSE 8080
CMD ["bash", "/app/deploy/start.sh"]
