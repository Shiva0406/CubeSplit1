# ============================================================
# FASTAPI BACKEND
# ============================================================

# Use Python 3.12 lightweight image.
FROM python:3.12-slim


# Don't create Python .pyc files.
ENV PYTHONDONTWRITEBYTECODE=1


# Send Python logs immediately to Docker logs.
ENV PYTHONUNBUFFERED=1


# Application working directory.
WORKDIR /app


# Install gcc in case a Python dependency needs compilation.
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*


# Copy dependency list first for Docker layer caching.
COPY requirements.txt .


# Upgrade pip.
RUN pip install --no-cache-dir --upgrade pip


# Install Python dependencies.
RUN pip install --no-cache-dir -r requirements.txt


# Copy the application source code.
COPY . .


# FastAPI/Uvicorn listens on port 8000.
EXPOSE 8000


# Start FastAPI.
#
# main:app means:
# main.py -> app = FastAPI()
#
# 0.0.0.0 allows connections from other containers.
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]