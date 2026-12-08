# Production image for Roomly Frontend (React + TypeScript + Vite → Nginx).
# Vite bakes VITE_* variables at build time (pass via --build-arg or compose build.args).

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY src ./src

ARG VITE_DATA_SOURCE=mock
ARG VITE_API_BASE_URL=http://localhost:3000
ARG VITE_ENABLE_DEV_TOOLBAR=true
ENV VITE_DATA_SOURCE=$VITE_DATA_SOURCE \
    VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_ENABLE_DEV_TOOLBAR=$VITE_ENABLE_DEV_TOOLBAR

RUN npm run build

FROM nginx:1.27-alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
