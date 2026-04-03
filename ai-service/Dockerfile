# ==============================
# 🔨 Build Stage
# ==============================
FROM python:3.11-slim AS builder

WORKDIR /app

# Install build dependencies (only what is actually needed)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libgl1 \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender1 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first (better layer caching)
COPY requirements.txt .

# Install Python dependencies into user directory
RUN pip install --no-cache-dir --user -r requirements.txt


# ==============================
# 🚀 Production Stage
# ==============================
FROM python:3.11-slim

WORKDIR /app

# Install runtime dependencies (no build-essential here)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender1 \
    libgomp1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy installed Python packages from builder
COPY --from=builder /root/.local /root/.local
ENV PATH=/root/.local/bin:$PATH

# Copy application code
COPY . .

# Create required directories
RUN mkdir -p uploads evidence models logs

# HuggingFace expects port 7860
EXPOSE 7860

# Health check (HF compatible)
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:7860/health || exit 1

# Start FastAPI server
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]