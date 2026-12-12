# syntax=docker/dockerfile:1

# --------- base ----------
FROM node:24-alpine AS base
WORKDIR /app

# ---------- deps: all dependencies (build and dev) ----------
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# ---------- build: compiles TypeScript into dist/ ----------
FROM deps AS build
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------- dev: used only by the dev Compose override (target: dev) ----------
FROM deps AS dev
ENV NODE_ENV=development
COPY tsconfig.json ./
COPY src ./src
USER node
EXPOSE 3000
CMD ["npm", "run", "dev"]

# ---------- prod: minimal runtime, non-root ----------
# Keep last so a build without --target defaults to production.
FROM base AS prod
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]

