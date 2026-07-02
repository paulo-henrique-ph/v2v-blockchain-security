# Container Workflows

This repository includes container definitions for the main runtime modules, with optional profiles for platform clients and simulation tooling.

## Included Modules

- `gateway-rsu/` (always-on service)
- `iota/` (test runner profile)
- `ethereum-poa/` (test runner profile)
- `hyperledger-fabric/client/nodejs/` (test runner profile)
- `simulation/` (optional tooling shell for Python + SUMO workflows)
- `simulation/` with OMNeT++ runtime (optional heavy profile)

## Build Images

```bash
docker compose -f docker-compose.yml build
```

## Run Gateway RSU

```bash
docker compose -f docker-compose.yml up gateway-rsu
```

This also starts OpenTelemetry dependencies:

- `otel-collector` (OTLP gRPC/HTTP collector)
- `jaeger` (trace backend + UI)

Jaeger UI:

```bash
http://localhost:16686
```

## Run Benchmarks Natively

```bash
cd benchmarks
npm run benchmark:all
npm run analyze
npm run report
```

## Run Platform Client Test Profiles

```bash
docker compose -f docker-compose.yml --profile iota run --rm iota
docker compose -f docker-compose.yml --profile ethereum run --rm ethereum-poa
docker compose -f docker-compose.yml --profile fabric run --rm fabric-client
```

## Simulation Container (Optional)

The simulation image includes Python analysis dependencies and SUMO tooling. OMNeT++/Veins are intentionally not bundled in this image.

```bash
docker compose -f docker-compose.yml --profile simulation run --rm -it simulation
```

Generated scenario artifacts are persisted on host at:

- `simulation/sumo/scenarios/`

If `simulation/omnetpp/run-veins` is unavailable, the run completes scenario generation and skips OMNeT++ execution with a warning.

## Simulation Container with OMNeT++ (Heavy Optional Profile)

Use this profile when you want OMNeT++ included in the image for quick runtime checks.

```bash
docker compose -f docker-compose.yml --profile simulation-omnet build simulation-omnet
docker compose -f docker-compose.yml --profile simulation-omnet run --rm -it simulation-omnet
```

Inside the container, verify OMNeT++ tooling:

```bash
opp_run -h | head -n 5
sumo --version
```

If you need a faster build iteration (skip OMNeT++ compile):

```bash
BUILD_OMNETPP=0 docker compose -f docker-compose.yml --profile simulation-omnet build simulation-omnet
```

Inside the container you can run, for example:

```bash
python3 scenarios/generate-urban-scenario.py --vehicles 100 --duration 600 --network urban-grid
python3 analysis/compare-approaches.py
```

## Notes

- Simulation processed output directory is bind-mounted:
  - `simulation/results/`
- You can override gateway backend selection with `BLOCKCHAIN_BACKEND` (`fabric`, `ethereum`, `iota`).
- OTLP endpoint defaults to `otel-collector:4317` in Compose and can be overridden with `OTEL_EXPORTER_OTLP_ENDPOINT`.



