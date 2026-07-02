#!/usr/bin/env node

const { spawn } = require('node:child_process');
const path = require('node:path');

const bridgeEntries = [
  {
    name: 'fabric',
    script: path.join(__dirname, 'fabric-bridge.js'),
    port: process.env.FABRIC_BRIDGE_PORT || '4101',
  },
  {
    name: 'ethereum',
    script: path.join(__dirname, 'ethereum-bridge.js'),
    port: process.env.ETHEREUM_BRIDGE_PORT || '4102',
  },
  {
    name: 'iota',
    script: path.join(__dirname, 'iota-bridge.js'),
    port: process.env.IOTA_BRIDGE_PORT || '4103',
  },
];

const children = [];

for (const entry of bridgeEntries) {
  const child = spawn(process.execPath, [entry.script], {
    stdio: 'inherit',
    env: {
      ...process.env,
      BRIDGE_PORT: entry.port,
    },
  });

  children.push(child);
  console.log(`[bridge-runner] started ${entry.name} bridge on port ${entry.port}`);
}

function stopAll() {
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
}

process.on('SIGINT', () => {
  stopAll();
  process.exit(0);
});

process.on('SIGTERM', () => {
  stopAll();
  process.exit(0);
});

