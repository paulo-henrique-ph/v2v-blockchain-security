#!/usr/bin/env bash
# Runs all simulation scenarios in batch mode

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

has_py_module() {
  python3 - "$1" <<'PY'
import importlib.util, sys
name = sys.argv[1]
sys.exit(0 if importlib.util.find_spec(name) else 1)
PY
}

if has_py_module sumolib; then
  python3 "$ROOT_DIR/scenarios/generate-urban-scenario.py" --vehicles 100 --duration 600 --network urban-grid
  python3 "$ROOT_DIR/scenarios/generate-highway-scenario.py" --vehicles 200 --duration 600 --length 5000
  python3 "$ROOT_DIR/scenarios/generate-mixed-scenario.py" --vehicles 150 --duration 600 --urban_ratio 0.5
else
  echo "[WARN] Python module 'sumolib' not found. Skipping scenario generation."
  echo "       Install with: python3 -m pip install sumolib"
fi

if [ -x "$ROOT_DIR/omnetpp/run-veins" ]; then
  cd "$ROOT_DIR/omnetpp"
  bash batch-run.sh
else
  echo "[WARN] Missing executable $ROOT_DIR/omnetpp/run-veins. Skipping OMNeT++ batch execution."
fi
