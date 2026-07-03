const test = require('node:test');
const assert = require('node:assert/strict');

const { createBridgeServer } = require('../lib/bridge-server');

async function withServer(options, fn) {
  const server = createBridgeServer(options);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('health endpoint returns status and platform', async () => {
  await withServer({ platform: 'fabric', mode: 'mock', confirmationDelayMs: 1 }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);

    const payload = await response.json();
    assert.equal(payload.status, 'ok');
    assert.equal(payload.platform, 'fabric');
  });
});

test('submit endpoint returns transaction receipt in mock mode', async () => {
  await withServer({ platform: 'iota', mode: 'mock', confirmationDelayMs: 1 }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messageId: 'MSG-123',
        senderId: 'VEHICLE-123',
        messageType: 'ROAD_HAZARD',
        priority: 1,
      }),
    });

    assert.equal(response.status, 200);
    const payload = await response.json();

    assert.equal(payload.success, true);
    assert.equal(payload.platform, 'iota');
    assert.equal(payload.messageId, 'MSG-123');
    assert.equal(payload.backend, 'iota');
    assert.equal(typeof payload.transactionId, 'string');
    assert.equal(payload.transactionId.length, 32);
    assert.equal(typeof payload.latencyMs, 'number');
  });
});

test('submit endpoint validates JSON', async () => {
  await withServer({ platform: 'ethereum', mode: 'mock', confirmationDelayMs: 1 }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid',
    });

    assert.equal(response.status, 400);
    const payload = await response.json();
    assert.equal(payload.success, false);
    assert.equal(payload.error, 'invalid_json');
  });
});

test('proxy mode injects targetBackend for gateway routing', async () => {
  let forwardedPayload = null;

  const upstreamServer = await new Promise((resolve) => {
    const server = require('node:http').createServer(async (req, res) => {
      let raw = '';
      req.on('data', (chunk) => { raw += chunk.toString('utf8'); });
      req.on('end', () => {
        forwardedPayload = JSON.parse(raw);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end('{"ok":true}');
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });

  const upstreamAddress = upstreamServer.address();
  const upstreamUrl = `http://127.0.0.1:${upstreamAddress.port}/api/v1/messages`;

  try {
    await withServer(
      {
        platform: 'fabric',
        mode: 'proxy',
        targetBackend: 'fabric',
        upstreamUrl,
      },
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messageId: 'MSG-PROXY-1',
            senderId: 'VEH-1',
            latitude: -23.5505,
            longitude: -46.6333,
            signature: 'sig-demo',
          }),
        });

        assert.equal(response.status, 200);
        const payload = await response.json();
        assert.equal(payload.success, true);
        assert.equal(payload.backend, 'fabric');
      }
    );

    assert.equal(forwardedPayload.targetBackend, 'fabric');
    assert.equal(forwardedPayload.metadata.targetBackend, 'fabric');
    assert.equal(forwardedPayload.messageId, 'MSG-PROXY-1');
    assert.equal(forwardedPayload.signature, 'sig-demo');
    assert.equal(forwardedPayload.latitude, -23.5505);
    assert.equal(forwardedPayload.longitude, -46.6333);
  } finally {
    await new Promise((resolve) => upstreamServer.close(resolve));
  }
});



