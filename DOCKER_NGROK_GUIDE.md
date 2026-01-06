# OneLink Docker + ngrok 自動部署指南

## 🎯 概述

這個方案讓你可以用**一個命令**啟動：
- ✅ 後端 FastAPI 服務
- ✅ 前端 React 開發伺服器
- ✅ ngrok 自動暴露到公網（HTTPS）

## 📋 前置準備

### 1. 取得 ngrok authtoken

1. 前往 https://dashboard.ngrok.com/get-started/your-authtoken
2. 登入你的 ngrok 帳號（或註冊新帳號）
3. 複製 authtoken（例如 `2abc123def456ghi789jkl0mn`）

### 2. 建立 .env 檔案

```bash
# 在專案根目錄建立 .env 檔案
cp .env.example .env
```

編輯 `.env`，填入你的 ngrok authtoken：
```env
NGROK_AUTHTOKEN=你的_ngrok_authtoken
PORT=8000
MAX_FILE_SIZE=10485760
ALLOWED_ORIGINS=*
```

## 🚀 使用方式

### 方法 1: 使用 Docker Compose（推薦）

**一鍵啟動所有服務**：
```bash
docker-compose up
```

**背景執行**：
```bash
docker-compose up -d
```

**查看日誌**：
```bash
docker-compose logs -f
```

**停止服務**：
```bash
docker-compose down
```

### 方法 2: 分別啟動（不使用 Docker）

**終端機 1 - 後端**：
```bash
cd backend
pip install -r requirements.txt
python main.py
```

**終端機 2 - 前端**：
```bash
cd frontend
npm install
npm run dev
```

**終端機 3 - ngrok**：
```bash
ngrok http 5173 --authtoken=你的_authtoken
```

## 🌐 訪問應用程式

### 啟動後，你會看到：

**Docker Compose 輸出**：
```
onelink-backend-1   | INFO:     Uvicorn running on http://0.0.0.0:8000
onelink-frontend-1  | ➜  Local:   http://localhost:5173/
onelink-ngrok-1     | Forwarding  https://abc123.ngrok-free.app -> http://frontend:5173
```

### 訪問方式：

1. **本地訪問**：
   - 前端：http://localhost:5173
   - 後端：http://localhost:8000
   - ngrok 管理介面：http://localhost:4040

2. **公網訪問**（任何設備）：
   - 前往 http://localhost:4040
   - 複製 ngrok 提供的 HTTPS 網址
   - 在任何設備開啟這個網址

## 🔧 ngrok 配置說明

### ngrok.yml 檔案結構

```yaml
authtoken: ${NGROK_AUTHTOKEN}  # 從環境變數讀取
version: "2"
region: jp  # 日本區域（延遲較低）

tunnels:
  frontend:
    addr: frontend:5173  # 前端服務
    proto: http
    schemes:
      - https
    
  backend:
    addr: backend:8000   # 後端服務
    proto: http
    schemes:
      - https
```

### 切換 ngrok 帳號

如果你想使用另一個 ngrok 帳號：

1. 取得新帳號的 authtoken
2. 更新 `.env` 檔案中的 `NGROK_AUTHTOKEN`
3. 重啟 Docker Compose：
   ```bash
   docker-compose down
   docker-compose up
   ```

## 📊 ngrok Web Interface

訪問 http://localhost:4040 可以看到：
- 📈 即時請求統計
- 🔍 所有 HTTP 請求詳情
- 🌐 WebSocket 連線狀態
- 📝 請求/響應內容

## ⚙️ 進階配置

### 固定 ngrok 網址（需付費方案）

編輯 `ngrok.yml`：
```yaml
tunnels:
  frontend:
    addr: frontend:5173
    proto: http
    subdomain: onelink-demo  # 固定子域名
```

### 自訂區域

可用區域：
- `us` - 美國
- `eu` - 歐洲
- `ap` - 亞太（新加坡）
- `au` - 澳洲
- `sa` - 南美
- `jp` - 日本
- `in` - 印度

修改 `ngrok.yml` 中的 `region` 欄位。

### 限制訪問（IP 白名單）

```yaml
tunnels:
  frontend:
    addr: frontend:5173
    proto: http
    ip_restriction:
      allow_cidrs:
        - 1.2.3.4/32  # 只允許特定 IP
```

## 🐛 故障排除

### 問題 1: ngrok 連線失敗

**錯誤訊息**：
```
ERROR:  authentication failed: invalid authtoken
```

**解決方法**：
1. 確認 `.env` 檔案中的 `NGROK_AUTHTOKEN` 正確
2. 確認 authtoken 沒有多餘的空格
3. 重新啟動 Docker Compose

### 問題 2: 前端無法連接後端

**檢查**：
1. 確認後端服務正在運行：
   ```bash
   curl http://localhost:8000/health
   ```

2. 檢查 Docker 網路：
   ```bash
   docker-compose ps
   ```

### 問題 3: ngrok 免費版限制

**限制**：
- ⏰ 連線時間：2 小時
- 🔗 URL 每次重啟會改變
- 👥 同時連線數：40

**解決方法**：
- 升級到付費方案（$8/月）
- 或使用 Cloud Run 部署（永久網址）

## 🚀 部署到 Google Cloud Run

當你測試完成，準備正式部署時：

### 步驟 1: 建置 Docker 映像

```bash
docker build -t gcr.io/YOUR_PROJECT_ID/onelink .
```

### 步驟 2: 推送到 Container Registry

```bash
docker push gcr.io/YOUR_PROJECT_ID/onelink
```

### 步驟 3: 部署到 Cloud Run

```bash
gcloud run deploy onelink \
  --image gcr.io/YOUR_PROJECT_ID/onelink \
  --platform managed \
  --region asia-east1 \
  --allow-unauthenticated \
  --port 8000 \
  --memory 512Mi
```

### 步驟 4: 取得永久網址

部署完成後，你會得到類似這樣的網址：
```
https://onelink-xxxxx-xx.a.run.app
```

**這個網址**：
- ✅ 永久有效
- ✅ 自動 HTTPS
- ✅ 全球 CDN
- ✅ 自動擴展
- ✅ 適合參賽和分享

## 📝 總結

### 開發階段（使用 Docker + ngrok）

```bash
# 一鍵啟動
docker-compose up

# 訪問 ngrok 管理介面取得公開網址
http://localhost:4040
```

### 正式部署（使用 Cloud Run）

```bash
# 建置並部署
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/onelink
gcloud run deploy onelink --image gcr.io/YOUR_PROJECT_ID/onelink --region asia-east1 --allow-unauthenticated
```

### 何時用哪個？

| 階段 | 工具 | 原因 |
|------|------|------|
| **開發測試** | Docker + ngrok | 快速迭代、跨設備測試 |
| **正式部署** | Cloud Run | 永久網址、穩定性、參賽 |

---

## ❓ 常見問題

**Q: Cloud Run 需要 ngrok 嗎？**
A: **不需要**。Cloud Run 部署後會自動提供公開 HTTPS 網址。

**Q: 可以同時使用兩個 ngrok 帳號嗎？**
A: 可以，只需切換 `.env` 中的 `NGROK_AUTHTOKEN` 即可。

**Q: Docker Compose 會自動配置 ngrok 嗎？**
A: 是的，只要在 `.env` 設定好 authtoken，執行 `docker-compose up` 就會自動啟動並配置 ngrok。

**Q: 如何查看 ngrok 提供的公開網址？**
A: 訪問 http://localhost:4040 或查看 Docker Compose 的日誌輸出。
