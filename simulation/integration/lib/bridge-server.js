const http = require('node:http');
const { randomUUID, createHash } = require('node:crypto');

const DEFAULT_DELAY_MS = {
  fabric: 90,
  ethereum: 180,
  iota: 60,
};

function safeJsonParse(raw) {
  try {
    return { value: JSON.parse(raw) };
  } catch (error) {
    return { error };
  }
}

function readRequestBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      resolve(Buffer.concat(chunks).toString('utf8'));
    });

    req.on('error', reject);
  });
}

function writeJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(`${JSON.stringify(payload)}\n`);
}

function normalizeMessage(input) {
  const message = input && typeof input === 'object' ? input : {};
  const nowIso = new Date().toISOString();
  const metadata = message.metadata && typeof message.metadata === 'object' ? message.metadata : {};

  return {
    ...message,
    messageId: String(message.messageId || randomUUID()),
    senderId: String(message.senderId || 'sim-vehicle'),
    messageType: String(message.messageType || 'GENERAL_INFO'),
    timestamp: String(message.timestamp || nowIso),
    priority: Number.isFinite(Number(message.priority)) ? Number(message.priority) : 2,
    payload: message.payload && typeof message.payload === 'object' ? message.payload : {},
    metadata,
  };
}

function withTargetBackend(message, targetBackend) {
  const metadata = message.metadata && typeof message.metadata === 'object'
    ? { ...message.metadata }
    : {};

  // Keep both top-level and metadata routing keys for compatibility.
  metadata.targetBackend = targetBackend;

  return {
    ...message,
    targetBackend,
    metadata,
  };
}

function buildReceipt(platform, message, receivedAtMs) {
  const transactionInput = `${platform}:${message.messageId}:${message.senderId}:${message.timestamp}`;
  const transactionId = createHash('sha256').update(transactionInput).digest('hex').slice(0, 32);
  const confirmationAtMs = Date.now();

  return {
    success: true,
    platform,
    transactionId,
    messageId: message.messageId,
    submittedAt: new Date(receivedAtMs).toISOString(),
    confirmedAt: new Date(confirmationAtMs).toISOString(),
    latencyMs: confirmationAtMs - receivedAtMs,
    backend: platform,
  };
}

function createBridgeServer(options) {
  const platform = options.platform;
  const mode = options.mode || 'mock';
  const upstreamUrl = options.upstreamUrl || '';
  const targetBackend = options.targetBackend || platform;
  const forceTargetBackend = options.forceTargetBackend !== false;
  const baseDelayMs = Number.isFinite(options.confirmationDelayMs)
    ? options.confirmationDelayMs
    : DEFAULT_DELAY_MS[platform];

  if (!platform) {
    throw new Error('platform is required');
  }

  const server = http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      writeJson(res, 200, {
        status: 'ok',
        platform,
        targetBackend,
        mode,
        upstreamUrl: upstreamUrl || null,
      });
      return;
    }

    if (req.method !== 'POST' || req.url !== '/submit') {
      writeJson(res, 404, {
        success: false,
        error: 'not_found',
      });
      return;
    }

    let rawBody;
    try {
      rawBody = await readRequestBody(req);
    } catch (error) {
      writeJson(res, 413, {
        success: false,
        error: 'request_too_large',
        details: error.message,
      });
      return;
    }

    const parsed = safeJsonParse(rawBody);
    if (parsed.error) {
      writeJson(res, 400, {
        success: false,
        error: 'invalid_json',
      });
      return;
    }

    const message = normalizeMessage(parsed.value);
    const receivedAtMs = Date.now();

    if (mode === 'proxy') {
      if (!upstreamUrl) {
        writeJson(res, 500, {
          success: false,
          error: 'proxy_target_missing',
        });
        return;
      }

      try {
        const proxyPayload = forceTargetBackend
          ? withTargetBackend(message, targetBackend)
          : message;

        const response = await fetch(upstreamUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(proxyPayload),
        });

        const bodyText = await response.text();
        let body = bodyText;
        const proxyParsed = safeJsonParse(bodyText);
        if (!proxyParsed.error) {
          body = proxyParsed.value;
        }

        writeJson(res, response.status, {
          success: response.ok,
          platform,
          backend: targetBackend,
          proxy: true,
          upstreamUrl,
          response: body,
        });
      } catch (error) {
        writeJson(res, 502, {
          success: false,
          error: 'proxy_failed',
          details: error.message,
        });
      }
      return;
    }

    setTimeout(() => {
      const receipt = buildReceipt(platform, message, receivedAtMs);
      writeJson(res, 200, receipt);
    }, baseDelayMs);
  });

  return server;
}

module.exports = {
  createBridgeServer,
};



