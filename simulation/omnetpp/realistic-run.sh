#!/usr/bin/env bash
# Research-oriented OMNeT++ batch runner with explicit per-run output names.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

cpu_count() {
  if command -v nproc >/dev/null 2>&1; then
    nproc
    return
  fi

  if command -v getconf >/dev/null 2>&1; then
    getconf _NPROCESSORS_ONLN
    return
  fi

  if command -v sysctl >/dev/null 2>&1; then
    sysctl -n hw.logicalcpu
    return
  fi

  echo 2
}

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
  echo "[WARN] Missing $INI_FILE. Skipping OMNeT++ realistic batch execution." >&2
  exit 0
fi

if ! command -v opp_run >/dev/null 2>&1; then
  echo "[WARN] opp_run is unavailable in current environment. Skipping OMNeT++ realistic batch execution." >&2
  exit 0
fi

SIM_LIB="$(find ./out -name 'libv2xsim*' -type f 2>/dev/null | head -n 1 || true)"

if [ -z "$SIM_LIB" ]; then
  echo "[INFO] Building OMNeT simulation model library (v2xsim)..."
  opp_makemake -f --deep -s -o v2xsim
  make MODE=release -j"$(cpu_count)"
  SIM_LIB="$(find ./out -name 'libv2xsim*' -type f | head -n 1)"
fi

if [ -z "$SIM_LIB" ]; then
  echo "[ERROR] Failed to build/find OMNeT simulation library (libv2xsim)." >&2
  exit 1
fi

REPETITIONS="${REPETITIONS:-5}"
WARMUP_PERIOD="${WARMUP_PERIOD:-100s}"
SIM_TIME_LIMIT="${SIM_TIME_LIMIT:-700s}"

PLATFORMS=(fabric ethereum iota)
SCENARIOS=(urban highway mixed)
VEHICLES=(50 100 200)

mkdir -p "../results/raw"

for platform in "${PLATFORMS[@]}"; do
  for scenario in "${SCENARIOS[@]}"; do
    for vehicles in "${VEHICLES[@]}"; do
      for ((rep = 1; rep <= REPETITIONS; rep++)); do
        scenario_title="$(to_title "$scenario")"
        platform_title="$(to_title "$platform")"
        config_name="${scenario_title}${vehicles}V-${platform_title}"
        seed_set="$((rep - 1))"
        output_prefix="../results/raw/${platform}_${scenario}_${vehicles}v_r${rep}"

        echo "[INFO] Running ${config_name} repetition ${rep}/${REPETITIONS}"

        if ! ./run-veins \
          -u Cmdenv \
          -l "$SIM_LIB" \
          -n "./simulations:./src" \
          -f "$INI_FILE" \
          -c "$config_name" \
          --warmup-period="$WARMUP_PERIOD" \
          --sim-time-limit="$SIM_TIME_LIMIT" \
          --seed-set="$seed_set" \
          --output-scalar-file="${output_prefix}.sca" \
          --output-vector-file="${output_prefix}.vec" \
          > "${output_prefix}.log" 2>&1; then
          echo "[WARN] OMNeT++ run failed for ${platform}/${scenario}/${vehicles}/r${rep}. See ${output_prefix}.log" >&2
        fi
      done
    done
  done
done

