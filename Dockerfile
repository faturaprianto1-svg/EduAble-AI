FROM node:22-bookworm-slim AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend ./
RUN npm run build

FROM python:3.11-slim-bookworm
ENV PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 FRONTEND_DIST=/srv/web STORAGE_DIR=/srv/data
RUN apt-get update && apt-get install -y --no-install-recommends espeak-ng libsndfile1 tesseract-ocr tesseract-ocr-ind ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /srv/api
COPY backend/requirements*.txt ./
ARG INSTALL_KOKORO=1
RUN if [ "$INSTALL_KOKORO" = "1" ]; then pip install torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cpu && pip install -r requirements.txt; else pip install -r requirements-base.txt; fi
COPY backend ./
COPY --from=web /web/dist /srv/web
RUN useradd --create-home --uid 10001 eduable && mkdir -p /srv/data && chown -R eduable:eduable /srv/data /srv/api /srv/web && chmod +x start.sh
USER eduable
EXPOSE 8015
CMD ["sh", "start.sh"]
