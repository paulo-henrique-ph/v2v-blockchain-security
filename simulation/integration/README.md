# Simulation Bridge Processes

This directory contains bridge processes used by simulation workloads to submit V2X messages to blockchain backends.

## What is implemented

Each bridge exposes the same HTTP API:

- `GET /health`
- `POST /submit`

Bridge scripts:

- `fabric-bridge.js`
- `ethereum-bridge.js`
- `iota-bridge.js`

Shared runtime:

- `lib/bridge-server.js`

## Run

Install dependencies (none external, but keeps npm workflow consistent):

```bash
cd /Users/paulopinto/Projects/v2x-blockchain-security/simulation/integration
npm install
```

Start all bridges:

```bash
cd /Users/paulopinto/Projects/v2x-blockchain-security/simulation/integration
npm run start:all
```

Start one bridge:

```bash
cd /Users/paulopinto/Projects/v2x-blockchain-security/simulation/integration
npm run start:fabric
```

## Configuration

Environment variables (all optional):

- `BRIDGE_PORT` - HTTP port for a single bridge process
- `BRIDGE_MODE` - `mock` (default) or `proxy`
- `BRIDGE_CONFIRMATION_DELAY_MS` - confirmation delay in `mock` mode
- `GATEWAY_RSU_URL` - default gateway endpoint used by all bridges in `proxy` mode (`http://localhost:3000/api/v1/messages`)
- `FABRIC_BRIDGE_UPSTREAM_URL`
- `ETHEREUM_BRIDGE_UPSTREAM_URL`
- `IOTA_BRIDGE_UPSTREAM_URL`
- `FABRIC_BRIDGE_PORT`
- `ETHEREUM_BRIDGE_PORT`
- `IOTA_BRIDGE_PORT`

In `proxy` mode, each bridge forwards `POST /submit` payloads to its upstream URL.
When forwarding, bridges inject `targetBackend` at top-level and in `metadata.targetBackend`
so `gateway-rsu` can route messages to the requested blockchain backend.

## API contract

`POST /submit` request body (minimal):

```json
{
  "messageId": "MSG-001",
  "senderId": "VEHICLE-001",
  "messageType": "EMERGENCY_BRAKE",
  "priority": 0,
  "timestamp": "2026-07-02T12:00:00Z"
}
```

Mock response example:

```json
{
  "success": true,
  "platform": "fabric",
  "transactionId": "...",
  "messageId": "MSG-001",
  "submittedAt": "...",
  "confirmedAt": "...",
  "latencyMs": 93,
  "backend": "fabric"
}
```

## Test

```bash
cd /Users/paulopinto/Projects/v2x-blockchain-security/simulation/integration
npm test
```


