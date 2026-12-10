# Unified Backend + Python ML Dockerfile for Render / Railway
FROM node:20-slim

# Install Python 3, pip, and minimal build/runtime libs
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    python3-venv \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Create Python virtual environment and install ML dependencies (CPU PyTorch for fast/lightweight deploy)
RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
ENV PYTHON_BIN="/opt/venv/bin/python"

COPY ml/requirements.txt ./ml/requirements.txt
RUN pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r ml/requirements.txt

# Install Backend Node.js dependencies
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --omit=dev

# Copy Backend and ML source + trained model weights
COPY backend ./backend
COPY ml ./ml

WORKDIR /app/backend

ENV PORT=3003
EXPOSE 3003

CMD ["node", "server.js"]
