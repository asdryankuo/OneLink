# 快速開始指南

## 🚀 方案 1: Docker + ngrok 自動部署（開發測試）

### 步驟 1: 設定 ngrok token

1. 建立 `.env` 檔案：
```bash
cp .env.example .env
```

2. 編輯 `.env`，填入你的 ngrok authtoken：
```env
NGROK_AUTHTOKEN=你的_ngrok_authtoken
```

> 💡 取得 authtoken：https://dashboard.ngrok.com/get-started/your-authtoken

### 步驟 2: 一鍵啟動

```bash
docker-compose up
```

### 步驟 3: 取得公開網址

訪問 http://localhost:4040，複製 ngrok 提供的 HTTPS 網址。

**完成！** 現在你可以在任何設備（包括 Safari）開啟這個網址測試 OneLink。

---

## ☁️ 方案 2: 部署到 Google Cloud Run（正式部署）

### 為什麼選擇 Cloud Run？

- ✅ **不需要 ngrok**：Cloud Run 自動提供公開 HTTPS 網址
- ✅ **永久網址**：例如 `https://onelink-xxx.a.run.app`
- ✅ **免費額度**：每月 200 萬次請求免費
- ✅ **適合參賽**：穩定、專業的部署方案

### 部署步驟

```bash
# 1. 建置並推送映像
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/onelink

# 2. 部署到 Cloud Run
gcloud run deploy onelink \
  --image gcr.io/YOUR_PROJECT_ID/onelink \
  --platform managed \
  --region asia-east1 \
  --allow-unauthenticated \
  --port 8000 \
  --memory 512Mi
```

部署完成後，你會得到永久網址：`https://onelink-xxxxx.a.run.app`

---

## 📊 方案比較

| 特性 | Docker + ngrok | Cloud Run |
|------|---------------|-----------|
| **設定時間** | 5 分鐘 | 15 分鐘 |
| **網址穩定性** | 每次重啟改變 | 永久固定 |
| **費用** | 免費 | 免費額度 |
| **適用場景** | 開發測試 | 正式部署、參賽 |
| **需要 ngrok** | ✅ 是 | ❌ 否 |

---

## 💡 建議流程

1. **現在**：使用 Docker + ngrok 快速測試
2. **測試完成後**：部署到 Cloud Run 獲得永久網址
3. **參賽**：提交 Cloud Run 網址

---

## 📝 詳細文件

- Docker + ngrok 完整指南：[DOCKER_NGROK_GUIDE.md](file:///C:/Users/Ryan.Guo/Desktop/Project/OneLink/DOCKER_NGROK_GUIDE.md)
- 跨設備測試指南：[TESTING.md](file:///C:/Users/Ryan.Guo/Desktop/Project/OneLink/TESTING.md)
- ngrok 使用指南：[NGROK_GUIDE.md](file:///C:/Users/Ryan.Guo/Desktop/Project/OneLink/NGROK_GUIDE.md)
