# OneLink Google Cloud Platform 完整部署指南

本指南提供前後端完整的 GCP 部署流程。

---

## 📋 部署架構

- **前端**: Google App Engine (靜態網站)
- **後端**: Google Cloud Run (支援 WebSocket)
- **區域建議**: `asia-east1` (台灣) 或 `us-central1` (美國)

---

## 🚀 完整部署流程

### 步驟 1: 前置準備

#### 1.1 確認 GCP 專案

```powershell
# 確認目前專案
gcloud config get-value project

# 如需切換專案
gcloud config set project YOUR_PROJECT_ID
```

#### 1.2 啟用必要的 API

```powershell
# 啟用 App Engine (前端)
gcloud services enable appengine.googleapis.com

# 啟用 Cloud Run (後端)
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com
gcloud services enable cloudbuild.googleapis.com
```

---

### 步驟 2: 部署後端到 Cloud Run

#### 2.1 進入後端目錄

```powershell
cd backend
```

#### 2.2 部署後端服務

```powershell
gcloud run deploy onelink-backend `
  --source . `
  --platform managed `
  --region asia-east1 `
  --allow-unauthenticated `
  --timeout 3600 `
  --max-instances 10 `
  --memory 512Mi `
  --cpu 1
```

**參數說明**:
- `--source .`: 從當前目錄建構 Docker 映像
- `--region asia-east1`: 部署到台灣區域
- `--allow-unauthenticated`: 允許公開存取
- `--timeout 3600`: 請求超時 1 小時 (支援 WebSocket 長連線)
- `--max-instances 10`: 最多 10 個實例 (成本控制)
- `--memory 512Mi`: 每個實例 512MB 記憶體
- `--cpu 1`: 每個實例 1 個 CPU

#### 2.3 取得後端 URL

```powershell
gcloud run services describe onelink-backend `
  --region asia-east1 `
  --format 'value(status.url)'
```

**範例輸出**:
```
https://onelink-backend-xxx-de.a.run.app
```

**⚠️ 重要**: 複製這個 URL,稍後需要設定到前端環境變數!

#### 2.4 返回專案根目錄

```powershell
cd ..
```

---

### 步驟 3: 設定前端環境變數

#### 3.1 編輯前端生產環境配置

編輯 `frontend/.env.production` 檔案:

```env
# 將後端 URL 替換為步驟 2.3 取得的 URL
VITE_API_BASE_URL=https://onelink-backend-xxx-de.a.run.app
VITE_WS_BASE_URL=wss://onelink-backend-xxx-de.a.run.app
```

**注意**:
- API 使用 `https://`
- WebSocket 使用 `wss://` (安全 WebSocket)

---

### 步驟 4: 部署前端到 App Engine

#### 4.1 進入前端目錄

```powershell
cd frontend
```

#### 4.2 建構前端

```powershell
npm run build
```

**預期輸出**: 會在 `dist/` 目錄生成靜態檔案

#### 4.3 部署到 App Engine

```powershell
gcloud app deploy
```

**互動提示**:
- 選擇區域 (建議選擇 `asia-east1` 與後端相同)
- 確認部署 (輸入 `Y`)

#### 4.4 取得前端 URL

```powershell
gcloud app browse
```

或手動查看:
```
https://YOUR_PROJECT_ID.uc.r.appspot.com
```

#### 4.5 返回專案根目錄

```powershell
cd ..
```

---

### 步驟 5: 設定後端 CORS

#### 5.1 設定允許的前端網域

使用步驟 4.4 取得的前端 URL:

```powershell
gcloud run services update onelink-backend `
  --region asia-east1 `
  --set-env-vars ALLOWED_ORIGINS=https://YOUR_PROJECT_ID.uc.r.appspot.com
```

**如果有多個允許的來源** (例如本地開發 + 生產環境):

```powershell
gcloud run services update onelink-backend `
  --region asia-east1 `
  --set-env-vars ALLOWED_ORIGINS=https://YOUR_PROJECT_ID.uc.r.appspot.com,http://localhost:5173
```

---

## ✅ 驗證部署

### 1. 測試後端健康檢查

```powershell
curl https://onelink-backend-xxx-de.a.run.app/health
```

**預期輸出**:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-06T...",
  "active_rooms": 0
}
```

### 2. 測試前端

在瀏覽器開啟前端 URL:
```
https://YOUR_PROJECT_ID.uc.r.appspot.com
```

### 3. 測試完整功能

1. 建立房間
2. 在另一個瀏覽器/分頁加入同一房間
3. 測試文字訊息
4. 測試檔案傳輸 (觀察進度條)

---

## 🔄 更新部署

### 更新後端

```powershell
cd backend
gcloud run deploy onelink-backend `
  --source . `
  --platform managed `
  --region asia-east1
cd ..
```

### 更新前端

```powershell
cd frontend
npm run build
gcloud app deploy
cd ..
```

---

## 📊 監控與日誌

### 查看後端日誌

```powershell
# 查看最近 50 條日誌
gcloud run services logs read onelink-backend `
  --region asia-east1 `
  --limit 50

# 即時查看日誌
gcloud run services logs tail onelink-backend `
  --region asia-east1
```

### 查看前端日誌

```powershell
gcloud app logs tail
```

### 查看服務狀態

```powershell
# 後端狀態
gcloud run services describe onelink-backend `
  --region asia-east1

# 前端狀態
gcloud app describe
```

---

## 🔧 常見問題

### Q1: WebSocket 連線失敗

**解決方案**:
1. 確認前端使用 `wss://` (不是 `ws://`)
2. 檢查後端 CORS 設定是否包含前端網域
3. 查看 Cloud Run 日誌確認錯誤訊息

```powershell
gcloud run services logs tail onelink-backend --region asia-east1
```

### Q2: CORS 錯誤

**解決方案**:
確認後端環境變數設定正確:

```powershell
# 查看目前環境變數
gcloud run services describe onelink-backend `
  --region asia-east1 `
  --format 'value(spec.template.spec.containers[0].env)'
```

### Q3: 檔案傳輸失敗

**解決方案**:
1. 確認檔案大小 < 100MB
2. 檢查後端日誌是否有錯誤
3. 確認 WebSocket 連線穩定

### Q4: 前端顯示舊版本

**解決方案**:
清除瀏覽器快取或使用無痕模式測試

---

## 💰 成本估算

### App Engine (前端)
- **免費額度**: 每天 28 小時實例時間
- **超過後**: 約 $0.05/小時

### Cloud Run (後端)
- **免費額度**:
  - 每月前 200 萬次請求
  - 每月前 180,000 vCPU-秒
  - 每月前 360,000 GiB-秒
- **超過後**: 按使用量計費

**節省成本建議**:
- 使用 `--min-instances 0` (無流量時不計費)
- 設定合理的 `--max-instances`
- 定期檢查 [GCP 計費頁面](https://console.cloud.google.com/billing)

---

## 🔒 安全性建議

### 1. 限制 CORS 來源

只允許特定網域存取:

```powershell
gcloud run services update onelink-backend `
  --region asia-east1 `
  --set-env-vars ALLOWED_ORIGINS=https://YOUR_PROJECT_ID.uc.r.appspot.com
```

### 2. 設定檔案大小限制

已在後端設定 100MB 限制,可在 `backend/main.py` 調整:

```python
MAX_FILE_SIZE = int(os.getenv("MAX_FILE_SIZE", 100 * 1024 * 1024))
```

### 3. 啟用 HTTPS

App Engine 和 Cloud Run 預設強制使用 HTTPS ✅

---

## 📚 相關資源

- [App Engine 文件](https://cloud.google.com/appengine/docs)
- [Cloud Run 文件](https://cloud.google.com/run/docs)
- [Cloud Run WebSocket 支援](https://cloud.google.com/run/docs/triggering/websockets)
- [GCP 定價計算機](https://cloud.google.com/products/calculator)

---

## 🎯 快速部署指令摘要

```powershell
# 1. 部署後端
cd backend
gcloud run deploy onelink-backend --source . --platform managed --region asia-east1 --allow-unauthenticated --timeout 3600 --max-instances 10 --memory 512Mi --cpu 1
cd ..

# 2. 更新前端環境變數 (編輯 frontend/.env.production)

# 3. 部署前端
cd frontend
npm run build
gcloud app deploy
cd ..

# 4. 設定後端 CORS
gcloud run services update onelink-backend --region asia-east1 --set-env-vars ALLOWED_ORIGINS=https://YOUR_PROJECT_ID.uc.r.appspot.com
```

---

**部署完成!** 🎉

您的 OneLink 應用程式現在已經在 Google Cloud Platform 上運行。
