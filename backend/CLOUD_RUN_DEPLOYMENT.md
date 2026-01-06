# Google Cloud Run 部署指南

本指南說明如何將 OneLink 後端部署到 Google Cloud Run。

## 📋 前置需求

1. ✅ 已安裝 Google Cloud SDK (gcloud CLI)
2. ✅ 已設定好 GCP 專案
3. ✅ 已在後端目錄下 (`backend/`)

## 🚀 部署步驟

### 步驟 1: 確認 GCP 專案設定

```bash
# 確認目前專案
gcloud config get-value project

# 如需切換專案
gcloud config set project YOUR_PROJECT_ID
```

### 步驟 2: 啟用必要的 API

```bash
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com
gcloud services enable cloudbuild.googleapis.com
```

### 步驟 3: 部署到 Cloud Run

Cloud Run 支援直接從原始碼建構並部署:

```bash
gcloud run deploy onelink-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --timeout 3600 \
  --max-instances 10 \
  --memory 512Mi \
  --cpu 1
```

**參數說明**:
- `--source .`: 從當前目錄建構
- `--region us-central1`: 部署到美國區域
- `--allow-unauthenticated`: 允許公開存取
- `--timeout 3600`: 請求超時 1 小時(支援 WebSocket 長連線)
- `--max-instances 10`: 最多 10 個實例(成本控制)
- `--memory 512Mi`: 每個實例 512MB 記憶體
- `--cpu 1`: 每個實例 1 個 CPU

### 步驟 4: 設定環境變數

部署後,設定前端網域的 CORS:

```bash
# 取得 App Engine 的 URL (假設前端已部署)
# 例如: https://github-test-478102.uc.r.appspot.com

gcloud run services update onelink-backend \
  --region asia-east1 \
  --set-env-vars ALLOWED_ORIGINS=https://github-test-478102.uc.r.appspot.com
```

如果有多個允許的來源:

```bash
gcloud run services update onelink-backend \
  --region asia-east1 \
  --set-env-vars ALLOWED_ORIGINS=https://domain1.com,https://domain2.com
```

### 步驟 5: 取得服務 URL

```bash
gcloud run services describe onelink-backend \
  --region asia-east1 \
  --format 'value(status.url)'
```

這個 URL 就是你的後端 API 端點,例如:
```
https://onelink-backend-xxx-uc.a.run.app
```

## 📝 本地測試 (可選)

在部署前,可以先在本地測試 Docker 映像:

```bash
# 建構映像
docker build -t onelink-backend .

# 執行容器
docker run -p 8080:8080 -e PORT=8080 onelink-backend

# 測試健康檢查
curl http://localhost:8080/health
```

## 🔧 常用指令

### 查看服務日誌

```bash
gcloud run services logs read onelink-backend \
  --region asia-east1 \
  --limit 50
```

### 即時查看日誌

```bash
gcloud run services logs tail onelink-backend \
  --region asia-east1
```

### 查看服務詳情

```bash
gcloud run services describe onelink-backend \
  --region asia-east1
```

### 更新服務配置

```bash
# 增加記憶體
gcloud run services update onelink-backend \
  --region asia-east1 \
  --memory 1Gi

# 調整最大實例數
gcloud run services update onelink-backend \
  --region asia-east1 \
  --max-instances 20
```

### 刪除服務

```bash
gcloud run services delete onelink-backend \
  --region asia-east1
```

## 🔄 更新部署流程

每次更新程式碼後:

```bash
# 重新部署(會自動建構新映像)
gcloud run deploy onelink-backend \
  --source . \
  --platform managed \
  --region asia-east1
```

## 🔒 安全性設定

### 限制存取來源

已透過 `ALLOWED_ORIGINS` 環境變數限制 CORS。

### 啟用身份驗證 (可選)

如果要求使用者必須登入 Google 帳號:

```bash
gcloud run services update onelink-backend \
  --region asia-east1 \
  --no-allow-unauthenticated
```

## 💰 成本控制

Cloud Run 的計費基於:
- **請求數量**: 每月前 200 萬次免費
- **運算時間**: 每月前 180,000 vCPU-秒免費
- **記憶體使用**: 每月前 360,000 GiB-秒免費
- **網路流量**: 每月前 1 GB 免費

**節省成本的建議**:
- 使用 `--min-instances 0` (預設值,無流量時不計費)
- 設定合理的 `--max-instances` 避免突發流量
- 定期檢查 [Cloud Run 用量](https://console.cloud.google.com/run)

## ⚙️ WebSocket 支援

Cloud Run 原生支援 WebSocket,但需注意:

1. **超時設定**: 已設定 `--timeout 3600` (1 小時)
2. **連線限制**: 單個實例最多 1000 個並發連線
3. **訊息大小**: 已在 Dockerfile 中設定 `--ws-max-size 157286400` (150MB)

## 🔧 疑難排解

### 部署失敗:權限不足

確保啟用了必要的 API:

```bash
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
```

### WebSocket 連線失敗

1. 確認前端使用 `wss://` (HTTPS 環境)
2. 檢查 CORS 設定是否包含前端網域
3. 查看 Cloud Run 日誌確認錯誤訊息

### 請求超時

WebSocket 長連線需要設定足夠的超時時間:

```bash
gcloud run services update onelink-backend \
  --region asia-east1 \
  --timeout 3600
```

### CORS 錯誤

確認環境變數設定正確:

```bash
# 查看目前環境變數
gcloud run services describe onelink-backend \
  --region asia-east1 \
  --format 'value(spec.template.spec.containers[0].env)'
```

## 📚 相關資源

- [Cloud Run 文件](https://cloud.google.com/run/docs)
- [Cloud Run 定價](https://cloud.google.com/run/pricing)
- [WebSocket 支援](https://cloud.google.com/run/docs/triggering/websockets)
- [環境變數設定](https://cloud.google.com/run/docs/configuring/environment-variables)
