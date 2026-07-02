#!/usr/bin/env node

const { createBridgeServer } = require('./lib/bridge-server');

const port = Number.parseInt(process.env.BRIDGE_PORT || '4102', 10);
const mode = (process.env.BRIDGE_MODE || 'mock').trim().toLowerCase();
const confirmationDelayMs = Number.parseInt(process.env.BRIDGE_CONFIRMATION_DELAY_MS || '180', 10);
const gatewayUrl = process.env.GATEWAY_RSU_URL || 'http://localhost:3000/api/v1/messages';

const server = createBridgeServer({
  platform: 'ethereum',
  mode,
  targetBackend: 'ethereum',
  upstreamUrl: process.env.ETHEREUM_BRIDGE_UPSTREAM_URL || gatewayUrl,
  confirmationDelayMs,
});

server.listen(port, '0.0.0.0', () => {
  console.log(`[ethereum-bridge] listening on http://0.0.0.0:${port} (mode=${mode})`);
});
