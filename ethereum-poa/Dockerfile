# syntax=docker/dockerfile:1.7

FROM node:20-alpine
WORKDIR /app

RUN apk add --no-cache python3 make g++ libc6-compat

COPY package*.json ./
RUN npm ci

COPY . .

RUN chown -R node:node /app

ENV NODE_ENV=production \
    HARDHAT_DISABLE_TELEMETRY_PROMPT=true

USER node
CMD ["npm", "test"]



