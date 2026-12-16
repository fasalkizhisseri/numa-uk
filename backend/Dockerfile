# NUMA UK cloud backend – no npm install needed (zero runtime dependencies)
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 DATA_DIR=/var/data
COPY package.json server.mjs ./
COPY lib ./lib
COPY scripts ./scripts
COPY public ./public
RUN mkdir -p /var/data && chown -R node:node /var/data /app
USER node
EXPOSE 3000
VOLUME ["/var/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "server.mjs"]
