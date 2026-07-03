import itertools
import json
import os

import pandas as pd
from scipy import stats


PROCESSED_DIR = '../results/processed'
RUNS_FILE = os.path.join(PROCESSED_DIR, 'latency-runs.csv')
POSTHOC_FILE = os.path.join(PROCESSED_DIR, 'posthoc-platforms.csv')
SUMMARY_FILE = os.path.join(PROCESSED_DIR, 'statistical-summary.json')


def holm_correction(pairs):
    ordered = sorted(enumerate(pairs), key=lambda item: item[1]['p_value'])
    m = len(pairs)
    adjusted = [None] * m

    for rank, (original_index, pair) in enumerate(ordered):
        adjusted_p = min(1.0, (m - rank) * pair['p_value'])
        adjusted[original_index] = adjusted_p

    # Holm correction requires monotonic non-decreasing adjusted p-values.
    monotonic = [0.0] * m
    for rank, (original_index, _) in enumerate(ordered):
        current = adjusted[original_index]
        monotonic[rank] = current if rank == 0 else max(monotonic[rank - 1], current)

    for rank, (original_index, _) in enumerate(ordered):
        adjusted[original_index] = min(1.0, monotonic[rank])

    return adjusted


def cliffs_delta(values_a, values_b):
    greater = 0
    lower = 0
    for value_a in values_a:
        for value_b in values_b:
            if value_a > value_b:
                greater += 1
            elif value_a < value_b:
                lower += 1

    total = len(values_a) * len(values_b)
    return 0.0 if total == 0 else (greater - lower) / total


def cliffs_magnitude(delta):
    abs_delta = abs(delta)
    if abs_delta < 0.147:
        return 'negligible'
    if abs_delta < 0.33:
        return 'small'
    if abs_delta < 0.474:
        return 'medium'
    return 'large'


def compare_platforms(runs_file=RUNS_FILE, alpha=0.05):
    runs = pd.read_csv(runs_file)
    by_platform = {
        platform: group['latency'].tolist()
        for platform, group in runs.groupby('platform')
    }

    h_stat, p_value = stats.kruskal(*by_platform.values())
    print(f'Kruskal-Wallis H-statistic: {h_stat}, p-value: {p_value}')

    pairs = []
    for platform_a, platform_b in itertools.combinations(sorted(by_platform.keys()), 2):
        sample_a = by_platform[platform_a]
        sample_b = by_platform[platform_b]
        u_stat, u_p_value = stats.mannwhitneyu(sample_a, sample_b, alternative='two-sided')
        delta = cliffs_delta(sample_a, sample_b)
        pairs.append({
            'platform_a': platform_a,
            'platform_b': platform_b,
            'u_stat': float(u_stat),
            'p_value': float(u_p_value),
            'cliffs_delta': float(delta),
            'effect_magnitude': cliffs_magnitude(delta),
        })

    adjusted_p_values = holm_correction(pairs)
    for pair, adjusted_p in zip(pairs, adjusted_p_values):
        pair['p_holm'] = float(adjusted_p)
        pair['significant_holm'] = bool(adjusted_p < alpha)

    posthoc_df = pd.DataFrame(pairs)
    posthoc_df.to_csv(POSTHOC_FILE, index=False)

    summary = {
        'alpha': alpha,
        'kruskal': {
            'h_stat': float(h_stat),
            'p_value': float(p_value),
            'significant': bool(p_value < alpha),
            'sample_sizes': {
                platform: len(values)
                for platform, values in by_platform.items()
            },
        },
        'pairwise': pairs,
    }

    with open(SUMMARY_FILE, 'w', encoding='utf-8') as fout:
        json.dump(summary, fout, indent=2)

    return summary


if __name__ == '__main__':
    compare_platforms()
