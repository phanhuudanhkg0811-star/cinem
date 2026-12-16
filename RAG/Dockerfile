FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/app/RAG/storage/huggingface \
    HF_HUB_DISABLE_XET=1 \
    RAG_EMBED_MODEL=intfloat/multilingual-e5-small \
    RAG_EMBED_DEVICE=cpu

WORKDIR /app

# CPU-only PyTorch keeps the image far smaller than the default CUDA build.
RUN python -m pip install --upgrade pip \
    && python -m pip install torch --index-url https://download.pytorch.org/whl/cpu \
    && python -m pip install tzdata

COPY requirements.txt ./RAG/requirements.txt
RUN python -m pip install -r RAG/requirements.txt

# Bake the embedding model into the image: no download when the container starts.
RUN python -c "from sentence_transformers import SentenceTransformer; \
SentenceTransformer('intfloat/multilingual-e5-small', device='cpu', cache_folder='/app/RAG/storage/models')"
ENV RAG_EMBED_LOCAL_ONLY=true

COPY . ./RAG
RUN sed -i 's/\r$//' ./RAG/docker-entrypoint.sh && chmod +x ./RAG/docker-entrypoint.sh

EXPOSE 8001

ENTRYPOINT ["./RAG/docker-entrypoint.sh"]
