# Parses OMNeT++/Veins simulation results for metrics extraction

import glob
import math
import os
import re

import pandas as pd


LOG_NAME_RE = re.compile(r'^(fabric|ethereum|iota)_(urban|highway|mixed)_(\d+)v(?:_r(\d+))?\.log$')
SCA_NAME_RE = re.compile(r'^(fabric|ethereum|iota)_(urban|highway|mixed)_(\d+)v(?:_r(\d+))?\.sca$')
ELAPSED_RE = re.compile(r'\*\* Event #1\s+t=1\s+Elapsed:\s+([0-9.eE+-]+)s')


def _parse_run_metadata(name, name_re):
    match = name_re.match(name)
    if not match:
        return None

    platform = match.group(1)
    scenario = match.group(2)
    vehicles = int(match.group(3))
    repetition = int(match.group(4)) if match.group(4) else 1
    return platform, scenario, vehicles, repetition


def _extract_e2e_latency_from_sca(path):
    with open(path, encoding='utf-8', errors='ignore') as fin:
        for line in fin:
            if 'e2eLatency:mean' not in line:
                continue

            parts = line.strip().split()
            if len(parts) < 3:
                continue

            try:
                return float(parts[-1])
            except ValueError:
                continue

    return None


def _parse_log_files(input_dir):
    rows = []
    for path in sorted(glob.glob(os.path.join(input_dir, '*.log'))):
        name = os.path.basename(path)
        metadata = _parse_run_metadata(name, LOG_NAME_RE)
        if not metadata:
            continue

        platform, scenario, vehicles, repetition = metadata

        with open(path, encoding='utf-8', errors='ignore') as fin:
            content = fin.read()

        elapsed_match = ELAPSED_RE.search(content)
        if not elapsed_match:
            continue

        latency_ms = float(elapsed_match.group(1)) * 1000.0
        rows.append({
            'platform': platform,
            'scenario': scenario,
            'vehicles': vehicles,
            'repetition': repetition,
            'latency': latency_ms,
            'source': name,
        })
    return rows


def _parse_sca_files(input_dir):
    rows = []
    for path in sorted(glob.glob(os.path.join(input_dir, '*.sca'))):
        name = os.path.basename(path)
        metadata = _parse_run_metadata(name, SCA_NAME_RE)
        if not metadata:
            continue

        platform, scenario, vehicles, repetition = metadata
        latency = _extract_e2e_latency_from_sca(path)

        if latency is not None:
            rows.append({
                'platform': platform,
                'scenario': scenario,
                'vehicles': vehicles,
                'repetition': repetition,
                'latency': latency,
                'source': name,
            })
    return rows


def parse_results(input_dir, output_file):
    # Prefer metric extraction from scalar outputs when present.
    results = _parse_sca_files(input_dir)
    if not results:
        results = _parse_log_files(input_dir)

    df_runs = pd.DataFrame(results)
    if df_runs.empty:
        raise RuntimeError(f'No simulation metrics found in {input_dir}')

    # Aggregate repetitions for each comparable experiment key.
    grouped = (
        df_runs.groupby(['platform', 'scenario', 'vehicles'])['latency']
        .agg(
            latency='mean',
            latency_std='std',
            latency_p50=lambda s: s.quantile(0.50),
            latency_p95=lambda s: s.quantile(0.95),
            latency_p99=lambda s: s.quantile(0.99),
            runs='count',
        )
        .reset_index()
    )
    grouped['latency_std'] = grouped['latency_std'].fillna(0.0)
    grouped['latency_ci95'] = grouped.apply(
        lambda row: 0.0 if row['runs'] <= 1 else 1.96 * row['latency_std'] / math.sqrt(row['runs']),
        axis=1,
    )

    df = grouped.sort_values(['platform', 'scenario', 'vehicles']).reset_index(drop=True)

    os.makedirs(os.path.dirname(output_file), exist_ok=True)
    df.to_csv(output_file, index=False)
    runs_output_file = os.path.join(os.path.dirname(output_file), 'latency-runs.csv')
    df_runs.sort_values(['platform', 'scenario', 'vehicles', 'repetition']).to_csv(runs_output_file, index=False)

    # Emit per-platform files expected by compare-approaches.py
    for platform in ('fabric', 'ethereum', 'iota'):
        subset = df[df['platform'] == platform][['latency']]
        if not subset.empty:
            platform_file = os.path.join(os.path.dirname(output_file), f'{platform}-latency.csv')
            subset.to_csv(platform_file, index=False)

    print(f'Parsed aggregated results saved to {output_file}')
    print(f'Parsed run-level results saved to {runs_output_file}')


if __name__ == '__main__':
    parse_results('../results/raw/', '../results/processed/latency.csv')
