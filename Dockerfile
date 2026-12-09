# Development stage für Hot Reload
FROM node:24-bookworm AS development
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Expose ports for Expo development server
EXPOSE 9090 8081 19000 19001

CMD ["npm", "run", "start"]

# Production build stage
FROM node:24-alpine AS production-builder
WORKDIR /app

ARG EXPO_PUBLIC_API_URL
ARG EXPO_PUBLIC_PREVIEW_WS_URL
ARG EXPO_PUBLIC_GUEST_ACCESS
ARG EXPO_PUBLIC_MEDIA_URL
ARG EXPO_PUBLIC_SITE_URL

ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL
ENV EXPO_PUBLIC_PREVIEW_WS_URL=$EXPO_PUBLIC_PREVIEW_WS_URL
ENV EXPO_PUBLIC_GUEST_ACCESS=$EXPO_PUBLIC_GUEST_ACCESS
ENV EXPO_PUBLIC_MEDIA_URL=$EXPO_PUBLIC_MEDIA_URL
ENV EXPO_PUBLIC_SITE_URL=$EXPO_PUBLIC_SITE_URL

RUN echo "API_URL=$EXPO_PUBLIC_API_URL"

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

# Fail the build before exporting if types, lint or tests are broken
RUN npm run typecheck && npx eslint src app && npm test

RUN npm run build-web
RUN npx tsc --project tsconfig.server.json

# Production stage
FROM node:24-alpine
WORKDIR /app

COPY package.json package-lock.json ./

# server.ts only needs these at runtime; the Expo/React Native toolchain is build-only.
# npm install instead of npm ci: the pruned package.json no longer matches the lockfile.
RUN node -e "const p=require('./package.json');const keep=['express','compression','morgan','expo-server'];p.dependencies=Object.fromEntries(keep.map(k=>[k,p.dependencies[k]]));delete p.devDependencies;delete p.overrides;require('fs').writeFileSync('package.json',JSON.stringify(p))" \
    && npm install --omit=dev

COPY --from=production-builder /app/serve ./serve

COPY --from=production-builder /app/dist/server.js ./server.js

# The page shell is rendered per request, so its link preview tags read this at runtime, not at build time
ARG EXPO_PUBLIC_SITE_URL
ENV EXPO_PUBLIC_SITE_URL=$EXPO_PUBLIC_SITE_URL

USER node

# server.ts listens on PORT, defaulting to 9090
EXPOSE 9090

CMD ["node", "server.js"]