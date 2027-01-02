# Build the same static site used by GitHub Pages.
FROM node:24-alpine AS builder
WORKDIR /work
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:stable-alpine AS web
COPY docker/nginx.conf /etc/nginx/nginx.conf
WORKDIR /srv/vfx
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=20s --timeout=4s --start-period=8s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/index.html || exit 1
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]

# BuildKit skips the Node stage when supplied with a complete release archive.
FROM web AS prebuilt
COPY dist/ ./

FROM web AS release
COPY --from=builder /work/dist/ ./
