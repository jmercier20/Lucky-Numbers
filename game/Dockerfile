# Stage 1: Build
FROM golang:1.25-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -o gameApp ./cmd/main.go

# Stage 2: Run
FROM alpine:3.20

WORKDIR /app
COPY --from=builder /app/gameApp .

CMD ["./gameApp"]

