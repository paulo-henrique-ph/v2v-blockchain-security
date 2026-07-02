#!/usr/bin/env node

const { createBridgeServer } = require('./lib/bridge-server');

const port = Number.parseInt(process.env.BRIDGE_PORT || '4101', 10);
const mode = (process.env.BRIDGE_MODE || 'mock').trim().toLowerCase();
const confirmationDelayMs = Number.parseInt(process.env.BRIDGE_CONFIRMATION_DELAY_MS || '90', 10);
const gatewayUrl = process.env.GATEWAY_RSU_URL || 'http://localhost:3000/api/v1/messages';

const server = createBridgeServer({
  platform: 'fabric',
  mode,
  targetBackend: 'fabric',
  upstreamUrl: process.env.FABRIC_BRIDGE_UPSTREAM_URL || gatewayUrl,
  confirmationDelayMs,
});

server.listen(port, '0.0.0.0', () => {
  console.log(`[fabric-bridge] listening on http://0.0.0.0:${port} (mode=${mode})`);
});
