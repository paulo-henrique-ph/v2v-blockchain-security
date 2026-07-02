#!/usr/bin/env bash
# Batch execution script for OMNeT++ simulation runs

set -euo pipefail

to_title() {
  printf '%s' "$1" | awk '{print toupper(substr($0,1,1)) tolower(substr($0,2))}'
}

if [ ! -x "./run-veins" ]; then
  echo "[ERROR] Missing executable ./run-veins in simulation/omnetpp" >&2
  echo "        Build/setup OMNeT++/Veins first, then rerun." >&2
  exit 1
fi

INI_FILE="./simulations/omnetpp.ini"

if [ ! -f "$INI_FILE" ]; then
  echo "[WARN] Missing $INI_FILE. Skipping OMNeT++ batch execution." >&2
  exit 0
fi

if ! command -v opp_run >/dev/null 2>&1; then
  echo "[WARN] opp_run is unavailable in current environment. Skipping OMNeT++ batch execution." >&2
  exit 0
fi

SIM_LIB="$(find ./out -name 'libv2xsim*' -type f 2>/dev/null | head -n 1 || true)"

if [ -z "$SIM_LIB" ]; then
  echo "[INFO] Building OMNeT simulation model library (v2xsim)..."
  opp_makemake -f --deep -s -o v2xsim
  make MODE=release -j"$(nproc)"
  SIM_LIB="$(find ./out -name 'libv2xsim*' -type f | head -n 1)"
fi

if [ -z "$SIM_LIB" ]; then
  echo "[ERROR] Failed to build/find OMNeT simulation library (libv2xsim)." >&2
  exit 1
fi

PLATFORMS=(fabric ethereum iota)
SCENARIOS=(urban highway mixed)
VEHICLES=(50 100 200)

for platform in "${PLATFORMS[@]}"; do
  for scenario in "${SCENARIOS[@]}"; do
    for v in "${VEHICLES[@]}"; do
      echo "Running $platform $scenario $v vehicles"
      mkdir -p "../results/raw"
      scenario_title="$(to_title "$scenario")"
      platform_title="$(to_title "$platform")"
      config_name="${scenario_title}${v}V-${platform_title}"
      if ! ./run-veins \
        -u Cmdenv \
        -l "$SIM_LIB" \
        -n "./simulations:./src" \
        -f "$INI_FILE" \
        -c "$config_name" \
        --output-scalar-file="../results/raw/${platform}_${scenario}_${v}v.sca" \
        --output-vector-file="../results/raw/${platform}_${scenario}_${v}v.vec" \
        > "../results/raw/${platform}_${scenario}_${v}v.log" 2>&1; then
        echo "[WARN] OMNeT++ run failed for ${platform}/${scenario}/${v}. See log: ../results/raw/${platform}_${scenario}_${v}v.log" >&2
      fi
    done
  done
done
