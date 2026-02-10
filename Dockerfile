FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache ffmpeg

# Dev stage - hot reload via volume mounts
FROM base AS dev
COPY package.json package-lock.json ./
RUN npm ci
EXPOSE 3000
CMD ["npm", "run", "dev"]

# Prod stage
FROM base AS prod
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
