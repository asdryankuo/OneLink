# ============================================
# 階段 1: 建置前端
# ============================================
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

# 複製前端依賴檔案
COPY frontend/package*.json ./

# 安裝依賴
RUN npm ci

# 複製前端原始碼
COPY frontend/ ./

# 建置前端
RUN npm run build

# ============================================
# 階段 2: 執行後端
# ============================================
FROM python:3.11-slim

WORKDIR /app

# 安裝 Python 依賴
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# 複製後端程式碼
COPY backend/ ./backend/

# 從前端建置階段複製建置結果
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# 設定環境變數
ENV PORT=8000
ENV PYTHONUNBUFFERED=1

# 暴露端口
EXPOSE 8000

# 啟動應用程式
CMD ["python", "-m", "uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
