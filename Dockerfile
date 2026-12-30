# Build only public information. No database or session credentials are build inputs.
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG FRL_RELEASE_SHA=unknown
ARG PUBLIC_ORIGIN=https://fragrancereviewlab.org
ENV PUBLIC_ORIGIN=$PUBLIC_ORIGIN \
    PUBLICATION_ENABLED=false \
    REGISTRATION_ENABLED=false \
    COMMUNITY_ENABLED=false \
    RATINGS_ENABLED=false \
    GOVERNANCE_APPROVED=false \
    PRIVACY_APPROVED=false \
    METRICS_ENABLED=false
RUN FRL_RELEASE_SHA="$FRL_RELEASE_SHA" npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ARG PUBLIC_ORIGIN=https://fragrancereviewlab.org
ARG FRL_RELEASE_SHA=unknown
LABEL org.opencontainers.image.title="Fragrance Review Lab" org.opencontainers.image.revision=$FRL_RELEASE_SHA
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PUBLIC_ORIGIN=$PUBLIC_ORIGIN HOSTNAME=0.0.0.0 PORT=3000 FRL_RELEASE_SHA=$FRL_RELEASE_SHA
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health',{signal:AbortSignal.timeout(8000)}).then(async r=>{const h=await r.json();if(!r.ok||h.status!=='ok'||(process.env.FRL_RELEASE_SHA!=='unknown'&&h.revision!==process.env.FRL_RELEASE_SHA))process.exit(1)}).catch(()=>process.exit(1))"
CMD ["npm","start"]
