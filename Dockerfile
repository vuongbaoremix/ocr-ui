# ===========================================
# Stage 1: Build frontend with Bun
# ===========================================
FROM oven/bun AS builder

WORKDIR /app

# Install dependencies first (cache layer)
COPY frontend/package.json frontend/bun.lock* ./
RUN bun install --frozen-lockfile 2>/dev/null || bun install

# Copy source and build
COPY frontend/ .
RUN bun run build

# ===========================================
# Stage 2: Production with nginx:alpine-slim
# ===========================================
FROM nginx:alpine-slim

# Remove default nginx config and html
RUN rm -rf /etc/nginx/conf.d /usr/share/nginx/html/*

# Copy nginx config template and entrypoint
COPY nginx/nginx.conf.template /etc/nginx/nginx.conf.template
COPY nginx/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Copy built frontend
COPY --from=builder /app/dist /usr/share/nginx/html

# Environment variables with defaults
ENV PARSER_URL=https://custom-parser.local
ENV MAX_UPLOAD_SIZE=100m

EXPOSE 80

ENTRYPOINT ["/entrypoint.sh"]
