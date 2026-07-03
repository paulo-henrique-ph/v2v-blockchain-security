# Generates LaTeX report and publication-ready figures

import os
import shutil
import subprocess
import json

import pandas as pd


def _format_pairwise_rows(pairwise_rows):
    if not pairwise_rows:
        return 'N/A & N/A & N/A & N/A & N/A \\\\'

    lines = []
    for row in pairwise_rows:
        label = f"{row['platform_a']} vs {row['platform_b']}"
        p_raw = f"{row['p_value']:.4g}"
        p_holm = f"{row['p_holm']:.4g}"
        delta = f"{row['cliffs_delta']:.3f}"
        magnitude = row['effect_magnitude']
        lines.append(f"{label} & {p_raw} & {p_holm} & {delta} & {magnitude} \\\\")
    return '\n'.join(lines)


def _render_report_template(template_text, p50, p95, p99, figure_suffix, stats_summary):
    rendered = template_text
    rendered = rendered.replace('__P50__', str(p50))
    rendered = rendered.replace('__P95__', str(p95))
    rendered = rendered.replace('__P99__', str(p99))
    rendered = rendered.replace('__FIGURE_SUFFIX__', figure_suffix)

    kruskal = stats_summary.get('kruskal', {})
    h_stat = kruskal.get('h_stat', 'N/A')
    p_value = kruskal.get('p_value', 'N/A')
    significant = 'yes' if kruskal.get('significant', False) else 'no'
    sample_sizes = kruskal.get('sample_sizes', {})

    rendered = rendered.replace('__KRUSKAL_H__', f"{h_stat:.6f}" if isinstance(h_stat, float) else str(h_stat))
    rendered = rendered.replace('__KRUSKAL_P__', f"{p_value:.6g}" if isinstance(p_value, float) else str(p_value))
    rendered = rendered.replace('__KRUSKAL_SIG__', significant)
    rendered = rendered.replace('__N_FABRIC__', str(sample_sizes.get('fabric', 'N/A')))
    rendered = rendered.replace('__N_ETHEREUM__', str(sample_sizes.get('ethereum', 'N/A')))
    rendered = rendered.replace('__N_IOTA__', str(sample_sizes.get('iota', 'N/A')))
    rendered = rendered.replace('__POSTHOC_ROWS__', _format_pairwise_rows(stats_summary.get('pairwise', [])))
    return rendered


def _load_statistical_summary(results_file):
    summary_file = os.path.join(os.path.dirname(results_file), 'statistical-summary.json')
    if not os.path.exists(summary_file):
        return {}
    with open(summary_file, encoding='utf-8') as fin:
        return json.load(fin)

def generate_latex_report(results_file, template_file, output_tex, final_pdf_dir):
    df = pd.read_csv(results_file)
    p50 = df['latency'].quantile(0.50)
    p95 = df['latency'].quantile(0.95)
    p99 = df['latency'].quantile(0.99)
    figure_suffix = '-gray' if os.getenv('FIGURE_STYLE', 'color').strip().lower() == 'grayscale' else ''

    with open(template_file, encoding='utf-8') as f:
        template_text = f.read()

    stats_summary = _load_statistical_summary(results_file)

    report = _render_report_template(template_text, p50, p95, p99, figure_suffix, stats_summary)

    out_dir = os.path.dirname(output_tex)
    os.makedirs(out_dir, exist_ok=True)

    with open(output_tex, 'w') as f:
        f.write(report)

    print(f"LaTeX report generated at {output_tex}")

    # Stage required plot PDFs next to the TeX file for reliable LaTeX includes.
    for stem in ('latency-cdf', 'heat-map', 'scalability-curve', 'latency-dispersion'):
        fig_name = f'{stem}{figure_suffix}.pdf'
        src = os.path.join(final_pdf_dir, fig_name)
        dst = os.path.join(out_dir, fig_name)
        if os.path.exists(src) and src != dst:
            shutil.copy2(src, dst)

    # Compile PDF when pdflatex is available in the environment.
    pdflatex = shutil.which('pdflatex')
    if not pdflatex:
        print('pdflatex not found; skipping PDF compilation')
        return

    tex_name = os.path.basename(output_tex)
    subprocess.run(
        [pdflatex, '-interaction=nonstopmode', '-halt-on-error', tex_name],
        cwd=out_dir,
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    generated_pdf = os.path.splitext(output_tex)[0] + '.pdf'
    os.makedirs(final_pdf_dir, exist_ok=True)
    final_pdf_path = os.path.join(final_pdf_dir, os.path.basename(generated_pdf))
    if generated_pdf != final_pdf_path:
        shutil.copy2(generated_pdf, final_pdf_path)
    print(f"PDF report generated at {final_pdf_path}")

if __name__ == '__main__':
    style = os.getenv('FIGURE_STYLE', 'color').strip().lower()
    output_dir = os.getenv('PDF_OUTPUT_DIR', '../results/pdfs').strip()
    build_dir = os.path.join(output_dir, 'build')
    output_name = 'comparison-report-gray.tex' if style == 'grayscale' else 'comparison-report.tex'
    output_tex = os.path.join(build_dir, output_name)
    generate_latex_report(
        '../results/processed/latency.csv',
        '../results/processed/report-template.tex',
        output_tex,
        output_dir,
    )
