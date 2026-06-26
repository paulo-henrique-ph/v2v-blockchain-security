# Makefile for v2x-blockchain-security
# Supports documented test/build workflows across modules.

.PHONY: help test test-all \
	test-gateway test-fabric test-fabric-chaincode test-fabric-client test-ethereum test-iota test-benchmarks \
	build-all build-gateway build-fabric-chaincode build-ethereum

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
