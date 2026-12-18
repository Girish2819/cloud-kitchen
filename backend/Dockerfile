FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --no-audit
COPY --chown=node:node src/ ./src/
COPY --chown=node:node scripts/migrate.js scripts/createAdmin.js ./scripts/
USER node
EXPOSE 5000
CMD ["node", "src/server.js"]
