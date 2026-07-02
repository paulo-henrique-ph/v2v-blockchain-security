# Makefile for v2x-blockchain-security
# Supports documented test/build workflows across modules.

.PHONY: help test test-all \
	test-gateway test-fabric test-fabric-chaincode test-fabric-client test-ethereum test-iota test-benchmarks \
	build-all build-gateway build-fabric-chaincode build-ethereum \
	docker-config docker-build docker-up docker-down docker-logs \
	docker-gateway docker-iota docker-ethereum docker-fabric docker-simulation docker-simulation-omnet docker-simulation-omnet-fast docker-observability \
	simulation-analyze simulation-report-pdf simulation-build-report simulation-build-report-gray simulation-clean simulation-clean-all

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
	@echo "  docker-simulation-omnet - build and open heavy OMNeT++ simulation profile"
	@echo "  docker-simulation-omnet-fast - build OMNeT++ profile without OMNeT++ compile"
	@echo "  docker-observability    - start jaeger + otel collector only"
	@echo "  simulation-analyze      - parse logs and generate analysis CSV artifacts"
	@echo "  simulation-build-report - generate color plots + LaTeX report artifacts"
	@echo "  simulation-build-report-gray - generate grayscale plots + LaTeX report artifacts"
	@echo "  simulation-report-pdf   - compile report PDF via Docker from generated artifacts"
	@echo "  simulation-clean        - clean generated simulation report artifacts"
	@echo "  simulation-clean-all    - clean report artifacts and processed analysis outputs"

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

docker-simulation-omnet:
	docker compose -f docker-compose.yml --profile simulation-omnet build simulation-omnet
	docker compose -f docker-compose.yml --profile simulation-omnet run --rm -it simulation-omnet

docker-simulation-omnet-fast:
	BUILD_OMNETPP=0 docker compose -f docker-compose.yml --profile simulation-omnet build simulation-omnet
	docker compose -f docker-compose.yml --profile simulation-omnet run --rm -it simulation-omnet

docker-observability:
	docker compose -f docker-compose.yml up -d jaeger otel-collector

# Simulation analysis/report workflows
simulation-analyze:
	cd simulation/analysis && python3 parse-results.py && python3 compare-approaches.py

simulation-build-report: simulation-analyze
	cd simulation/analysis && python3 plot-latency.py && python3 generate-report.py

simulation-build-report-gray: simulation-analyze
	cd simulation/analysis && FIGURE_STYLE=grayscale python3 plot-latency.py && FIGURE_STYLE=grayscale python3 generate-report.py

simulation-report-pdf: simulation-build-report
	cd simulation/results/pdfs/build && docker run --rm -v "$$PWD:/work" -w /work texlive/texlive:latest pdflatex -interaction=nonstopmode -halt-on-error comparison-report.tex && cp comparison-report.pdf ..

simulation-clean:
	rm -f simulation/results/pdfs/*.pdf
	rm -f simulation/results/pdfs/build/*.aux simulation/results/pdfs/build/*.log simulation/results/pdfs/build/*.out simulation/results/pdfs/build/*.toc
	rm -f simulation/results/pdfs/build/*.pdf simulation/results/pdfs/build/*.tex

simulation-clean-all: simulation-clean
	rm -f simulation/results/processed/latency.csv simulation/results/processed/latency-runs.csv
	rm -f simulation/results/processed/fabric-latency.csv simulation/results/processed/ethereum-latency.csv simulation/results/processed/iota-latency.csv
	rm -f simulation/results/processed/simulation-analysis-report.md simulation/results/processed/simulation-log-analysis.csv simulation/results/processed/simulation-log-summary.json

