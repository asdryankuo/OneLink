# 🔗 OneLink - 跨設備即時通訊

<div align="center">

![OneLink Logo](https://img.shields.io/badge/OneLink-即時通訊-6366f1?style=for-the-badge)
[![Google Cloud Run](https://img.shields.io/badge/Google%20Cloud-Run-4285F4?style=for-the-badge&logo=google-cloud)](https://cloud.google.com/run)
[![FastAPI](https://img.shields.io/badge/FastAPI-WebSocket-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-TypeScript-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)

**無需登入,即時連接你的所有設備**

[功能特色](#-功能特色) • [快速開始](#-快速開始) • [部署指南](#自動化部署-cloud-build) • [技術架構](#-技術架構)

</div>

---

## 📖 專案簡介

OneLink 是一個輕量級的即時通訊網頁應用程式,專為跨設備訊息傳遞而設計。無需註冊帳號,只需一個房間代碼,即可在不同設備之間快速傳遞文字訊息和檔案。

### 使用場景

- 📱 **跨設備複製貼上**: 在手機和電腦之間快速傳遞文字
- 📁 **臨時檔案傳輸**: 無需登入雲端硬碟,直接傳送檔案
- 💼 **會議協作**: 快速分享連結和資料給同事
- 🔒 **隱私保護**: 訊息不儲存,離開房間即清除

---

## ✨ 功能特色

### 核心功能

- ⚡ **即時通訊**: 基於 WebSocket 的即時訊息傳遞
- 🔑 **房間機制**: 使用 6 位數代碼建立/加入房間
- 📤 **檔案傳輸**: 支援最大 10MB 的檔案傳輸
- 🎨 **現代化 UI**: 深色主題 + Glassmorphism 效果
- 📱 **響應式設計**: 完美支援手機、平板、桌面
- 🔒 **房間隔離**: 訊息只在同房間內傳遞
- 🚀 **無需登入**: 零門檻使用

### 技術亮點

- 🐍 **FastAPI + WebSocket**: 高效能即時通訊後端
- ⚛️ **React + TypeScript**: 型別安全的前端開發
- 🐳 **Docker 容器化**: 一鍵部署到任何環境
- ☁️ **Cloud Run 就緒**: 完整的 GCP 部署配置
- 🎯 **零資料庫**: 純記憶體運作,隱私優先

---

## 🚀 快速開始

### 前置需求

- Node.js 18+ 
- Python 3.11+
- Docker (可選)

### 本地開發

#### 方法 1: 分別啟動前後端

**1. 啟動後端**

```bash
cd backend
pip install -r requirements.txt
python main.py
```

後端將在 `http://localhost:8000` 啟動

**2. 啟動前端**

```bash
cd frontend
npm install
npm run dev
```

前端將在 `http://localhost:5173` 啟動

#### 方法 2: 生產環境 Docker

```bash
# 建置映像
docker build -t onelink .

# 執行容器
docker run -p 8000:8000 onelink
```

訪問 `http://localhost:8000` 即可使用。

---

## ☁️ 部署到 Google Cloud Run

### 準備工作

1. 安裝 [Google Cloud SDK](https://cloud.google.com/sdk/docs/install)
2. 建立 GCP 專案並啟用 Cloud Run API

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

### 手動部署

```bash
# 建置並推送映像
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/onelink

# 部署到 Cloud Run
gcloud run deploy onelink \
  --image gcr.io/YOUR_PROJECT_ID/onelink \
  --platform managed \
  --region asia-east1 \
  --allow-unauthenticated \
  --port 8000 \
  --memory 512Mi
```

### 自動化部署 (Cloud Build)

專案已包含 `cloudbuild.yaml`,可設定 CI/CD：

```bash
# 觸發建置
gcloud builds submit
```

或連接 GitHub 倉庫實現自動部署。

---

## 🏗️ 技術架構

### 後端架構

```
backend/
├── main.py                 # FastAPI 主應用程式
├── connection_manager.py   # WebSocket 連線管理器
├── models.py              # Pydantic 資料模型
└── requirements.txt       # Python 依賴
```

**核心技術:**
- **FastAPI**: 現代化的 Python Web 框架
- **WebSocket**: 全雙工即時通訊協議
- **Uvicorn**: ASGI 伺服器

### 前端架構

```
frontend/src/
├── App.tsx                # 主應用程式 (房間建立/加入)
├── components/
│   ├── ChatRoom.tsx       # 聊天室主介面
│   ├── MessageList.tsx    # 訊息列表
│   └── FileUpload.tsx     # 檔案上傳
└── App.css               # 全域樣式
```

**核心技術:**
- **React 18**: 宣告式 UI 框架
- **TypeScript**: 型別安全
- **Vite**: 極速建置工具
- **WebSocket API**: 瀏覽器原生 WebSocket

---

## 📁 專案結構

```
OneLink/
├── backend/                 # 後端程式碼
│   ├── main.py
│   ├── connection_manager.py
│   ├── models.py
│   └── requirements.txt
├── frontend/                # 前端程式碼
│   ├── src/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   └── components/
│   ├── package.json
│   └── vite.config.ts
├── Dockerfile              # 生產環境 Docker 配置
├── docker-compose.yml      # 開發環境 Docker Compose
├── cloudbuild.yaml         # Google Cloud Build 配置
├── .env.example            # 環境變數範例
└── README.md
```

---

## 🎮 使用方式

### 建立房間

1. 開啟 OneLink 網頁
2. 點擊「建立新房間」
3. 系統自動生成 6 位數房間代碼
4. 分享代碼給其他設備

### 加入房間

1. 在另一台設備開啟 OneLink
2. 輸入房間代碼
3. 點擊「加入房間」
4. 開始即時通訊！

### 傳送訊息

- 在輸入框輸入文字,按 Enter 或點擊「發送」

### 傳送檔案

- 點擊 📎 圖示選擇檔案
- 或直接拖放檔案到按鈕上
- 檔案大小限制: 10MB

---

## 🔧 環境變數

建立 `.env` 檔案 (參考 `.env.example`):

```env
# 伺服器埠號
PORT=8000

# 檔案大小限制 (bytes)
MAX_FILE_SIZE=10485760

# CORS 允許的來源
ALLOWED_ORIGINS=*
```

---

## 🎯 參賽資訊

本專案參加 [Dev.to Google AI 2025 挑戰賽](https://dev.to/challenges/new-year-new-you-google-ai-2025-12-31)

**挑戰主題**: New Year, New You  
**技術棧**: Google Cloud Run + FastAPI + React  
**創新點**: 零登入、即時通訊、跨設備協作

---

## 📝 授權

MIT License

---

## 🙏 致謝

- [FastAPI](https://fastapi.tiangolo.com/) - 現代化 Python Web 框架
- [React](https://react.dev/) - UI 框架
- [Vite](https://vitejs.dev/) - 前端建置工具
- [Google Cloud Run](https://cloud.google.com/run) - 無伺服器容器平台

---

<div align="center">

**用 OneLink 連接你的世界** 🔗

Made with ❤️ for seamless cross-device communication

</div>