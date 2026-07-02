# Generates LaTeX report and publication-ready figures

import os
import shutil
import subprocess

import pandas as pd


def _render_report_template(template_text, p50, p95, p99, figure_suffix):
    rendered = template_text
    rendered = rendered.replace('__P50__', str(p50))
    rendered = rendered.replace('__P95__', str(p95))
    rendered = rendered.replace('__P99__', str(p99))
    rendered = rendered.replace('__FIGURE_SUFFIX__', figure_suffix)
    return rendered

def generate_latex_report(results_file, template_file, output_tex, final_pdf_dir):
    df = pd.read_csv(results_file)
    p50 = df['latency'].quantile(0.50)
    p95 = df['latency'].quantile(0.95)
    p99 = df['latency'].quantile(0.99)
    figure_suffix = '-gray' if os.getenv('FIGURE_STYLE', 'color').strip().lower() == 'grayscale' else ''

    with open(template_file, encoding='utf-8') as f:
        template_text = f.read()

    report = _render_report_template(template_text, p50, p95, p99, figure_suffix)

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
