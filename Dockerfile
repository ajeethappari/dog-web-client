FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY angular.json tsconfig.json ./
COPY src ./src
RUN npm run build

FROM nginx:stable-alpine
ENV DOG_API_UPSTREAM=backend:8080
ENV NGINX_ENVSUBST_FILTER=^DOG_API_UPSTREAM$
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/dog-web-client/browser/ /usr/share/nginx/html/
HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
