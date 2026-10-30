# Development stage für Hot Reload
FROM node:24-bookworm AS development
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm install

# Expose ports for Expo development server
EXPOSE 9090 8081 19000 19001

CMD ["npm", "run", "start"]

# Production build stage
FROM node:24-alpine AS production-builder
WORKDIR /app

ARG EXPO_PUBLIC_API_URL
ARG EXPO_PUBLIC_PREVIEW_WS_URL

ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL
ENV EXPO_PUBLIC_PREVIEW_WS_URL=$EXPO_PUBLIC_PREVIEW_WS_URL

RUN echo "API_URL=$EXPO_PUBLIC_API_URL"

COPY package.json package-lock.json ./

RUN npm install

COPY . .

# Fail the build before exporting if types or lint are broken
RUN npm run typecheck && npx eslint src app

RUN npm run build-web
RUN npx tsc --project tsconfig.server.json

# Production stage
FROM node:24-alpine
WORKDIR /app

COPY package.json package-lock.json ./

# server.ts only needs these at runtime; the Expo/React Native toolchain is build-only
RUN node -e "const p=require('./package.json');const keep=['express','compression','morgan','expo-server'];p.dependencies=Object.fromEntries(keep.map(k=>[k,p.dependencies[k]]));delete p.devDependencies;delete p.overrides;require('fs').writeFileSync('package.json',JSON.stringify(p))" \
    && npm install --omit=dev

COPY --from=production-builder /app/serve ./serve

COPY --from=production-builder /app/dist/server.js ./server.js

EXPOSE 80

CMD ["node", "server.js"]