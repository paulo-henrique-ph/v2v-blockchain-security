# syntax=docker/dockerfile:1.7

FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        python3 \
        python3-pip \
        python3-venv \
        ca-certificates \
        sumo \
        sumo-tools \
        bash \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
COPY . .

RUN python3 -m pip install --no-cache-dir -r requirements.txt \
    && chmod +x /app/run-all-scenarios.sh \
    && useradd --create-home --shell /bin/bash appuser \
    && chown -R appuser:appuser /app

USER appuser

# OMNeT++/Veins are not bundled here due heavyweight toolchain requirements.
# This image supports scenario generation and Python analysis workflows.
CMD ["bash"]



