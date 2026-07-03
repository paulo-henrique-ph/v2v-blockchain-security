const { NodeSDK } = require('@opentelemetry/sdk-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-grpc');
const { resourceFromAttributes } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');
const api = require('@opentelemetry/api');

const HEARTBEAT_INTERVAL_MS = Number.parseInt(process.env.LIVE_HEARTBEAT_MS || '15000', 10);
const gatewayUrl = process.env.GATEWAY_RSU_URL || 'http://gateway-rsu:3000/api/v1/messages';

function emitHeartbeat(tracer) {
  const span = tracer.startSpan('fabric.live.heartbeat', {
    attributes: {
      'service.mode': 'live-modules',
      'blockchain.platform': 'hyperledger-fabric',
    },
  });
  span.addEvent('heartbeat');
  span.end();
}

async function submitGatewayCall(tracer) {
  const span = tracer.startSpan('fabric.live.gateway.submit', {
    attributes: {
      'service.mode': 'live-modules',
      'blockchain.platform': 'hyperledger-fabric',
      'http.method': 'POST',
      'http.url': gatewayUrl,
    },
  });

  const spanCtx = api.trace.setSpan(api.context.active(), span);
  const headers = { 'content-type': 'application/json' };
  api.propagation.inject(spanCtx, headers);

  const now = new Date();
  const payload = {
    messageId: `LIVE-FABRIC-${Date.now()}`,
    messageType: 'EMERGENCY_BRAKE',
    senderId: 'LIVE-FABRIC',
    timestamp: now.toISOString(),
    priority: 0,
    latitude: -23.5505,
    longitude: -46.6333,
    signature: 'sig-live',
    targetBackend: 'fabric',
  };

  try {
    const response = await fetch(gatewayUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    span.setAttribute('http.status_code', response.status);
  } catch (error) {
    span.recordException(error);
  } finally {
    span.end();
  }
}

async function main() {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'otel-collector:4317';
  const exporterUrl = endpoint.includes('://') ? endpoint : `http://${endpoint}`;
  const sdk = new NodeSDK({
    resource: resourceFromAttributes({
      [SemanticResourceAttributes.SERVICE_NAME]: 'hyperledger-fabric-client',
      [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: process.env.OTEL_ENVIRONMENT || 'docker',
      'service.mode': 'live-modules',
    }),
    traceExporter: new OTLPTraceExporter({
      url: exporterUrl,
    }),
  });

  await sdk.start();
  const tracer = api.trace.getTracer('hyperledger-fabric-client-live');
  console.log(`[fabric-live] telemetry heartbeat loop started (otlp=${exporterUrl})`);

  emitHeartbeat(tracer);
  await submitGatewayCall(tracer);
  const interval = setInterval(() => {
    emitHeartbeat(tracer);
    void submitGatewayCall(tracer);
  }, HEARTBEAT_INTERVAL_MS);

  const shutdown = async (signal) => {
    clearInterval(interval);
    console.log(`[fabric-live] received ${signal}, shutting down telemetry`);
    await sdk.shutdown();
    process.exit(0);
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

main().catch((error) => {
  console.error('[fabric-live] startup failed:', error);
  process.exit(1);
});




