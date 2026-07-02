# syntax=docker/dockerfile:1.7

FROM golang:1.25.6-alpine AS builder
WORKDIR /src

RUN apk add --no-cache ca-certificates tzdata

COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download

COPY . .
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build -trimpath -ldflags="-s -w" -o /out/v2x-gateway ./cmd/server/main.go

FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /app
COPY --from=builder /out/v2x-gateway /app/v2x-gateway

EXPOSE 3000 50051

ENV BLOCKCHAIN_BACKEND=fabric

USER nonroot:nonroot
ENTRYPOINT ["/app/v2x-gateway"]

