# Tiny image: static Rust binary (with the React app embedded) on distroless.
FROM rust:1-alpine AS build
RUN apk add --no-cache musl-dev nodejs npm && npm install -g corepack && corepack enable
WORKDIR /app
# Frontend toolchain first, for better layer caching (pnpm version comes from package.json)
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN cargo build --release

FROM gcr.io/distroless/static-debian12
COPY --from=build /app/target/release/surfacel /surfacel
ENV HOST=0.0.0.0 PORT=8080 ALLOW_CUSTOM_ENDPOINTS=false
EXPOSE 8080
ENTRYPOINT ["/surfacel"]
