# syntax=docker/dockerfile:1

# 1. Build stage
FROM rust:1.85-slim-bookworm AS builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    pkg-config \
    libssl-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy workspace/app manifests
COPY Cargo.toml Cargo.lock ./

# Copy source code and embedded migrations
COPY src ./src

# Build production binary with release optimizations
RUN cargo build --release

# 2. Production runtime stage
FROM debian:bookworm-slim AS runner

WORKDIR /app

# Install runtime dependencies and SSL certificates
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    libssl3 \
    sqlite3 \
    && rm -rf /var/lib/apt/lists/*

# Create persistent storage directories
RUN mkdir -p /data/keys

# Copy binary from builder
COPY --from=builder /app/target/release/mulverse-platform /usr/local/bin/mulverse-platform

# Set runtime defaults
ENV MULVERSE_HOST=0.0.0.0
ENV MULVERSE_PORT=8080
ENV MULVERSE_DATABASE_URL="sqlite:/data/mulverse_platform.db?mode=rwc"
ENV MULVERSE_SIGNING_KEY_DIR="/data/keys"

EXPOSE 8080

CMD ["mulverse-platform"]
