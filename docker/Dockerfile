FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --upgrade pip \
    && pip install "openviking[local-embed]"

WORKDIR /app

COPY config/openviking.local.json /app/config/openviking.local.json

EXPOSE 1933

CMD ["openviking-server", "--config", "/app/config/openviking.local.json", "--host", "0.0.0.0", "--port", "1933"]
