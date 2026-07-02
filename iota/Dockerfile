# syntax=docker/dockerfile:1.7

FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN chown -R node:node /app

ENV NODE_ENV=production

USER node
CMD ["npm", "test"]



