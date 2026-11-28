FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    ENABLE_REAL_ML=true \
    HF_HOME=/app/.cache/huggingface

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev \
    gcc \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install CPU-optimized PyTorch first
RUN pip install --upgrade pip && \
    pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu

# Install FastAPI, DB, DICOM & OpenCLIP/Transformers dependencies
COPY requirements.ml.txt ./
RUN pip install --no-cache-dir -r requirements.ml.txt

# Pre-warm Microsoft BiomedCLIP weights into image cache so cold requests are fast
RUN python -c "import open_clip; open_clip.create_model_from_pretrained('hf-hub:microsoft/BiomedCLIP-PubMedBERT_256-vit_base_patch16_224'); print('BiomedCLIP cached!')" || true

COPY . .

EXPOSE 8000

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
