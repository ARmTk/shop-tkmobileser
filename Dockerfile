FROM node:22-alpine

ARG APP_REVISION=unknown
LABEL org.opencontainers.image.revision=$APP_REVISION

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY app ./app

ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]
