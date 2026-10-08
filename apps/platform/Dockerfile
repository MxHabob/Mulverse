# syntax=docker/dockerfile:1

# 1. Build stage
FROM rust:slim-bookworm AS builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    pkg-config \
    libssl-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy workspace/app manifests
COPY apps/platform/Cargo.toml apps/platform/Cargo.lock ./

# Copy source code and embedded migrations
COPY apps/platform/src ./src

# Build production binary with release optimizations and BuildKit caching
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/usr/local/cargo/git \
    --mount=type=cache,target=/app/target \
    cargo build --release && \
    cp /app/target/release/mulverse-platform /usr/local/bin/mulverse-platform

# 2. Production runtime stage
FROM debian:bookworm-slim AS runner

WORKDIR /app

# Install runtime dependencies, SSL certificates, and curl for health check
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    libssl3 \
    sqlite3 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create dedicated non-root user and persistent storage directories
RUN groupadd -g 10001 mulverse && \
    useradd -u 10001 -g mulverse -m -s /bin/bash mulverse && \
    mkdir -p /data/keys /data/artifacts && \
    chown -R mulverse:mulverse /data /app

# Copy binary from builder
COPY --from=builder /usr/local/bin/mulverse-platform /usr/local/bin/mulverse-platform

# Set runtime defaults
ENV MULVERSE_HOST=0.0.0.0
ENV MULVERSE_PORT=8080
ENV MULVERSE_DATABASE_URL="sqlite:/data/mulverse_platform.db?mode=rwc"
ENV MULVERSE_SIGNING_KEY_DIR="/data/keys"
ENV MULVERSE_ARTIFACT_STORAGE_DIR="/data/artifacts"

# Switch to non-root user
USER mulverse:mulverse

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

CMD ["mulverse-platform"]
