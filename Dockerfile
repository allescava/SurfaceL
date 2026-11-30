# Tiny image: static Rust binary on distroless.
FROM rust:1-alpine AS build
RUN apk add --no-cache musl-dev
WORKDIR /app
COPY . .
RUN cargo build --release

FROM gcr.io/distroless/static-debian12
COPY --from=build /app/target/release/surfacel /surfacel
ENV HOST=0.0.0.0 PORT=8080 ALLOW_CUSTOM_ENDPOINTS=false
EXPOSE 8080
ENTRYPOINT ["/surfacel"]
