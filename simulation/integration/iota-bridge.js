#!/usr/bin/env node

const { createBridgeServer } = require('./lib/bridge-server');

const port = Number.parseInt(process.env.BRIDGE_PORT || '4103', 10);
const mode = (process.env.BRIDGE_MODE || 'mock').trim().toLowerCase();
const confirmationDelayMs = Number.parseInt(process.env.BRIDGE_CONFIRMATION_DELAY_MS || '60', 10);
const gatewayUrl = process.env.GATEWAY_RSU_URL || 'http://localhost:3000/api/v1/messages';

const server = createBridgeServer({
  platform: 'iota',
  mode,
  targetBackend: 'iota',
  upstreamUrl: process.env.IOTA_BRIDGE_UPSTREAM_URL || gatewayUrl,
  confirmationDelayMs,
});

server.listen(port, '0.0.0.0', () => {
  console.log(`[iota-bridge] listening on http://0.0.0.0:${port} (mode=${mode})`);
});
