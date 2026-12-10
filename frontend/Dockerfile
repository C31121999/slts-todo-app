# ---- deps: install once, shared by the test and build stages ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- test: `docker compose --profile test run --rm frontend-tests` ----
FROM deps AS test
COPY . .
CMD ["npm", "test"]

# ---- build: compile TypeScript and bundle React ----
FROM deps AS build
COPY . .
RUN npm run build

# ---- runtime: static files served by nginx, /api proxied to Laravel ----
FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
