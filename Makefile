# Makefile for v2x-blockchain-security
# Supports documented test/build workflows across modules.

.PHONY: help test test-all \
	test-gateway test-fabric test-fabric-chaincode test-fabric-client test-ethereum test-iota test-benchmarks \
	build-all build-gateway build-fabric-chaincode build-ethereum \
	docker-config docker-build docker-up docker-down docker-logs \
	docker-gateway docker-iota docker-ethereum docker-fabric docker-simulation docker-observability

help:
	@echo "Available targets:"
	@echo "  test-gateway            - gateway-rsu make check"
	@echo "  test-fabric-chaincode   - hyperledger-fabric/chaincode/go go test ./..."
	@echo "  test-fabric-client      - hyperledger-fabric/client/nodejs npm test"
	@echo "  test-fabric             - run both Fabric test suites"
	@echo "  test-ethereum           - ethereum-poa npm test"
	@echo "  test-iota               - iota npm test"
	@echo "  test-benchmarks         - benchmarks npm test"
	@echo "  test-all                - run core tests across modules"
	@echo "  build-gateway           - gateway-rsu make build"
	@echo "  build-fabric-chaincode  - hyperledger-fabric/chaincode/go go build"
	@echo "  build-ethereum          - ethereum-poa npm run compile"
	@echo "  build-all               - run documented build commands"
	@echo "  docker-config           - validate docker compose configuration"
	@echo "  docker-build            - build all compose images"
	@echo "  docker-up               - start gateway + observability stack"
	@echo "  docker-down             - stop compose services"
	@echo "  docker-logs             - tail compose logs"
	@echo "  docker-gateway          - run gateway service"
	@echo "  docker-iota             - run iota profile tests"
	@echo "  docker-ethereum         - run ethereum profile tests"
	@echo "  docker-fabric           - run fabric client profile tests"
	@echo "  docker-simulation       - open simulation profile shell"
	@echo "  docker-observability    - start jaeger + otel collector only"

test:
	@echo "Use one of the test-* targets or run 'make test-all'."

# Gateway RSU tests/checks
test-gateway:
	$(MAKE) -C gateway-rsu check

# Hyperledger Fabric tests
test-fabric-chaincode:
	cd hyperledger-fabric/chaincode/go && go test ./...

test-fabric-client:
	cd hyperledger-fabric/client/nodejs && npm test

test-fabric: test-fabric-chaincode test-fabric-client

# Ethereum PoA tests
test-ethereum:
	cd ethereum-poa && npm test

# IOTA tests
test-iota:
	cd iota && npm test

# Benchmarks tests
test-benchmarks:
	cd benchmarks && npm test

# Run all documented tests sequentially
test-all: test-gateway test-fabric test-ethereum test-iota test-benchmarks

# Build targets aligned with module documentation
build-gateway:
	$(MAKE) -C gateway-rsu build

build-fabric-chaincode:
	cd hyperledger-fabric/chaincode/go && go build

build-ethereum:
	cd ethereum-poa && npm run compile

build-all: build-gateway build-fabric-chaincode build-ethereum

# Docker/Compose workflows
docker-config:
	docker compose -f docker-compose.yml --profile iota --profile ethereum --profile fabric --profile simulation config > /tmp/v2x-compose-config.yaml

docker-build:
	docker compose -f docker-compose.yml build

docker-up:
	docker compose -f docker-compose.yml up -d gateway-rsu jaeger otel-collector

docker-down:
	docker compose -f docker-compose.yml down

docker-logs:
	docker compose -f docker-compose.yml logs -f --tail=200

docker-gateway:
	docker compose -f docker-compose.yml up gateway-rsu

docker-iota:
	docker compose -f docker-compose.yml --profile iota run --rm iota

docker-ethereum:
	docker compose -f docker-compose.yml --profile ethereum run --rm ethereum-poa

docker-fabric:
	docker compose -f docker-compose.yml --profile fabric run --rm fabric-client

docker-simulation:
	docker compose -f docker-compose.yml --profile simulation run --rm -it simulation

docker-observability:
	docker compose -f docker-compose.yml up -d jaeger otel-collector

