# Plots latency CDFs and comparative figures from processed results

import matplotlib
matplotlib.use('Agg')

import matplotlib.pyplot as plt
import numpy as np
import os
import pandas as pd
from matplotlib.lines import Line2D


plt.rcParams.update({
    'font.size': 11,
    'axes.titlesize': 13,
    'axes.labelsize': 12,
    'legend.fontsize': 9,
    'xtick.labelsize': 10,
    'ytick.labelsize': 10,
    'figure.dpi': 150,
})


FIGURE_STYLE = os.getenv('FIGURE_STYLE', 'color').strip().lower()
PDF_OUTPUT_DIR = os.getenv('PDF_OUTPUT_DIR', '../results/pdfs').strip()
LATENCY_AXIS_LABEL = 'Latency (ms)'


def _styled_output(path):
    if FIGURE_STYLE != 'grayscale':
        return path
    base, ext = os.path.splitext(path)
    return f'{base}-gray{ext}'


def _platform_style(platform):
    if FIGURE_STYLE == 'grayscale':
        styles = {
            'fabric': {'color': '#111111', 'linestyle': '-'},
            'ethereum': {'color': '#555555', 'linestyle': '--'},
            'iota': {'color': '#888888', 'linestyle': '-.'},
        }
        return styles[platform]

    styles = {
        'fabric': {'color': '#1f77b4', 'linestyle': '-'},
        'ethereum': {'color': '#ff7f0e', 'linestyle': '-'},
        'iota': {'color': '#2ca02c', 'linestyle': '-'},
    }
    return styles[platform]


def _load(input_file):
    df = pd.read_csv(input_file)
    required = {'platform', 'scenario', 'vehicles', 'latency'}
    missing = required.difference(df.columns)
    if missing:
        raise ValueError(f'Missing columns in {input_file}: {sorted(missing)}')
    if 'latency_ci95' not in df.columns:
        # Keep backward compatibility with older processed files.
        df['latency_ci95'] = 0.0
    return df


def plot_latency_cdf(df, output_file):
    fig, ax = plt.subplots(figsize=(9, 5.5))
    platform_order = ['fabric', 'ethereum', 'iota']

    for platform in platform_order:
        sub = df[df['platform'] == platform]['latency'].dropna().sort_values()
        if sub.empty:
            continue
        y = np.arange(1, len(sub) + 1) / len(sub)
        style = _platform_style(platform)
        ax.plot(
            sub.values,
            y,
            color=style['color'],
            linestyle=style['linestyle'],
            linewidth=2.3,
            label=f'{platform} (n={len(sub)}, mean={sub.mean():.2f} ms)',
        )

    ax.set_xlabel(LATENCY_AXIS_LABEL)
    ax.set_ylabel('CDF')
    ax.set_title('Latency CDF by Platform')
    ax.grid(True, linestyle='--', alpha=0.35)
    ax.legend(title='Series', fontsize=9)
    fig.tight_layout()
    fig.savefig(output_file)
    plt.close(fig)
    print(f'Latency CDF saved to {output_file}')


def plot_heat_map(df, output_file):
    scenario_order = ['urban', 'highway', 'mixed']
    platform_order = ['fabric', 'ethereum', 'iota']

    # Use median to keep the heat map robust against occasional outlier runs.
    pivot = df.pivot_table(index='scenario', columns='platform', values='latency', aggfunc='median')
    pivot = pivot.reindex(index=scenario_order, columns=platform_order)

    fig, ax = plt.subplots(figsize=(8, 5))
    cmap = 'Greys' if FIGURE_STYLE == 'grayscale' else 'viridis'
    im = ax.imshow(pivot.values, aspect='auto', cmap=cmap)
    ax.set_xticks(range(len(pivot.columns)))
    ax.set_yticks(range(len(pivot.index)))
    ax.set_xticklabels(pivot.columns)
    ax.set_yticklabels(pivot.index)
    ax.set_xlabel('Platform')
    ax.set_ylabel('Scenario')
    ax.set_title('Median Latency Heat Map (ms)')

    for i in range(len(pivot.index)):
        for j in range(len(pivot.columns)):
            value = pivot.iat[i, j]
            if pd.notna(value):
                ax.text(j, i, f'{value:.3f}', ha='center', va='center', color='white')

    cbar = fig.colorbar(im, ax=ax)
    cbar.set_label(LATENCY_AXIS_LABEL)
    fig.tight_layout()
    fig.savefig(output_file)
    plt.close(fig)
    print(f'Heat map saved to {output_file}')


def plot_scalability_curve(df, output_file):
    fig, ax = plt.subplots(figsize=(9, 5.5))

    grouped = (
        df.groupby(['platform', 'vehicles'])[['latency', 'latency_ci95']]
        .agg({'latency': 'mean', 'latency_ci95': 'mean'})
        .reset_index()
        .sort_values(['platform', 'vehicles'])
    )

    for platform, sub in grouped.groupby('platform'):
        style = _platform_style(platform)
        ax.errorbar(
            sub['vehicles'],
            sub['latency'],
            yerr=sub['latency_ci95'],
            marker='o',
            color=style['color'],
            linestyle=style['linestyle'],
            linewidth=2,
            capsize=4,
            label=f'{platform} (mean +/- 95% CI)',
        )

    ax.set_xlabel('Vehicles')
    ax.set_ylabel(LATENCY_AXIS_LABEL)
    ax.set_title('Scalability Curve (Mean latency with 95% CI)')
    ax.grid(True, linestyle='--', alpha=0.4)
    ax.legend()
    fig.tight_layout()
    fig.savefig(output_file)
    plt.close(fig)
    print(f'Scalability curve saved to {output_file}')


def plot_latency_dispersion(df, output_file):
    fig, ax = plt.subplots(figsize=(9.5, 5.8))
    platform_order = ['fabric', 'ethereum', 'iota']
    scenario_markers = {
        'urban': 'o',
        'highway': 's',
        'mixed': '^',
    }
    scenario_offsets = {
        'urban': -2.5,
        'highway': 0.0,
        'mixed': 2.5,
    }

    for platform in platform_order:
        platform_df = df[df['platform'] == platform]
        for scenario, marker in scenario_markers.items():
            sub = platform_df[platform_df['scenario'] == scenario].sort_values('vehicles')
            if sub.empty:
                continue
            x = sub['vehicles'].to_numpy() + scenario_offsets[scenario]
            ax.errorbar(
                x,
                sub['latency'],
                yerr=sub['latency_ci95'],
                fmt=marker,
                color=_platform_style(platform)['color'],
                capsize=4,
                linestyle=_platform_style(platform)['linestyle'],
                linewidth=1.8,
                alpha=0.85,
            )

    ax.set_xlabel('Vehicles (offset by scenario for readability)')
    ax.set_ylabel(LATENCY_AXIS_LABEL)
    ax.set_title('Latency Dispersion Across Scenarios')
    ax.grid(True, linestyle='--', alpha=0.35)

    platform_handles = [
        Line2D(
            [0],
            [0],
            color=_platform_style(p)['color'],
            linestyle=_platform_style(p)['linestyle'],
            lw=2,
            label=p,
        )
        for p in platform_order
    ]
    scenario_handles = [
        Line2D([0], [0], marker=m, color='black', linestyle='None', markersize=7, label=s)
        for s, m in scenario_markers.items()
    ]

    platform_legend = ax.legend(handles=platform_handles, title='Platform (color)', loc='upper left', fontsize=9)
    ax.add_artist(platform_legend)
    ax.legend(handles=scenario_handles, title='Scenario (marker)', loc='upper right', fontsize=9)

    fig.tight_layout()
    fig.savefig(output_file)
    plt.close(fig)
    print(f'Latency dispersion saved to {output_file}')


if __name__ == '__main__':
    data = _load('../results/processed/latency.csv')
    os.makedirs(PDF_OUTPUT_DIR, exist_ok=True)
    plot_latency_cdf(data, _styled_output(os.path.join(PDF_OUTPUT_DIR, 'latency-cdf.pdf')))
    plot_heat_map(data, _styled_output(os.path.join(PDF_OUTPUT_DIR, 'heat-map.pdf')))
    plot_scalability_curve(data, _styled_output(os.path.join(PDF_OUTPUT_DIR, 'scalability-curve.pdf')))
    plot_latency_dispersion(data, _styled_output(os.path.join(PDF_OUTPUT_DIR, 'latency-dispersion.pdf')))
