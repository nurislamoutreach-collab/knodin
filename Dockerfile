FROM node:24-alpine
WORKDIR /app

COPY server.js ./
COPY lib ./lib
COPY public ./public
COPY data ./data

RUN mkdir -p /app/storage

ENV NODE_ENV=production HOST=0.0.0.0 PORT=80 LEADS_FILE=/app/storage/leads.jsonl
EXPOSE 80

VOLUME ["/app/storage"]
CMD ["node", "server.js"]
