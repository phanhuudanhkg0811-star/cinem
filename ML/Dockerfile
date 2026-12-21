FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY requirements-serve.txt ./
RUN python -m pip install --upgrade pip \
    && python -m pip install -r requirements-serve.txt

# Keep the image limited to the files required at serving time.
COPY serving ./ML/serving
COPY uc17 ./ML/uc17
COPY calendar ./ML/calendar
COPY sql ./ML/sql
COPY models ./ML/models

EXPOSE 8002

CMD ["uvicorn", "ML.serving.app:app", "--host", "0.0.0.0", "--port", "8002"]
