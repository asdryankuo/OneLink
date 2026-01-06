# OneLink 跨設備測試指南

## 🌐 如何在不同設備上測試

### 步驟 1: 確認你的電腦 IP 位址

根據你的網路配置，你的 IP 位址是：
- **乙太網路**: `10.64.xxx.xxx` (請執行 `ipconfig` 查看完整 IP)

### 步驟 2: 重新啟動前端開發伺服器

由於我已經修改了 `vite.config.ts`，你需要重新啟動前端伺服器：

1. **停止目前的前端伺服器** (按 `Ctrl+C` 或 `q + Enter`)
2. **重新啟動**:
   ```bash
   cd frontend
   npm run dev
   ```

3. **確認輸出**，你應該會看到類似這樣的訊息：
   ```
   VITE v7.3.0  ready in 347 ms

   ➜  Local:   http://localhost:5173/
   ➜  Network: http://10.64.xxx.xxx:5173/  👈 這個就是其他設備要用的網址
   ```

### 步驟 3: 在其他設備上開啟

**在手機或其他電腦上**:
1. 確保設備連接到**相同的 Wi-Fi 網路**
2. 開啟瀏覽器
3. 輸入網址: `http://YOUR_IP:5173`（例如 `http://10.64.50.123:5173`）

### 步驟 4: 測試即時通訊

#### 測試方案 A: 同一台電腦的不同瀏覽器視窗

1. 在 Chrome 開啟 `http://localhost:5173`
2. 點擊「建立新房間」，記下房間代碼（例如 `ABC123`）
3. 在另一個 Chrome 無痕視窗開啟 `http://localhost:5173`
4. 輸入房間代碼 `ABC123`，點擊「加入房間」
5. 在任一視窗發送訊息，應該會在兩個視窗同時顯示

#### 測試方案 B: 不同設備

1. **電腦上**:
   - 開啟 `http://localhost:5173`
   - 點擊「建立新房間」
   - 記下房間代碼（例如 `XYZ789`）

2. **手機上**:
   - 開啟 `http://YOUR_IP:5173`（例如 `http://10.64.50.123:5173`）
   - 輸入房間代碼 `XYZ789`
   - 點擊「加入房間」

3. **測試功能**:
   - ✅ 在電腦發送訊息，手機應該即時收到
   - ✅ 在手機發送訊息，電腦應該即時收到
   - ✅ 測試檔案傳輸（點擊 📎 圖示上傳檔案）

---

## 🔧 故障排除

### 問題 1: 其他設備無法連接

**可能原因**: 防火牆阻擋了 5173 端口

**解決方法**:
```powershell
# 在 PowerShell (管理員權限) 執行
New-NetFirewallRule -DisplayName "Vite Dev Server" -Direction Inbound -LocalPort 5173 -Protocol TCP -Action Allow
```

### 問題 2: WebSocket 連線失敗

**檢查後端是否正常運行**:
```bash
# 在瀏覽器開啟
http://localhost:8000/health
```

應該會看到:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-06T11:30:00",
  "active_rooms": 0
}
```

### 問題 3: 前端顯示但無法發送訊息

**檢查瀏覽器控制台** (F12):
- 看看是否有 WebSocket 連線錯誤
- 確認 WebSocket URL 是否正確

---

## 📱 快速測試腳本

### Windows PowerShell

```powershell
# 1. 取得你的 IP 位址
ipconfig | Select-String "IPv4"

# 2. 測試後端健康狀態
curl http://localhost:8000/health

# 3. 在新終端機啟動前端
cd frontend
npm run dev
```

### 預期結果

當一切正常時，你應該看到：

**前端輸出**:
```
VITE v7.3.0  ready in 347 ms

➜  Local:   http://localhost:5173/
➜  Network: http://10.64.50.123:5173/  👈 分享這個給其他設備
```

**後端輸出**:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete.
```

---

## 🎯 測試清單

- [ ] 在電腦瀏覽器開啟 `http://localhost:5173`
- [ ] 建立新房間並記下代碼
- [ ] 在另一個瀏覽器視窗加入同一房間
- [ ] 測試訊息即時同步
- [ ] 測試檔案上傳和下載
- [ ] 在手機開啟 `http://YOUR_IP:5173`
- [ ] 手機加入同一房間
- [ ] 測試跨設備訊息傳遞
- [ ] 測試跨設備檔案傳輸

---

## 💡 小技巧

### 使用 QR Code 快速分享

你可以使用線上工具生成 QR Code：
1. 前往 https://www.qr-code-generator.com/
2. 輸入你的網址（例如 `http://10.64.50.123:5173`）
3. 用手機掃描 QR Code 即可快速開啟

### 使用 ngrok 進行外網測試

如果你想讓不在同一網路的設備也能測試：

```bash
# 安裝 ngrok
# 下載: https://ngrok.com/download

# 啟動 ngrok
ngrok http 5173
```

ngrok 會提供一個公開網址（例如 `https://abc123.ngrok.io`），任何人都可以透過這個網址訪問你的應用程式。

---

## 📞 需要協助？

如果遇到問題，請檢查：
1. ✅ 前端和後端都在運行
2. ✅ 設備在同一個 Wi-Fi 網路
3. ✅ 防火牆沒有阻擋 5173 端口
4. ✅ IP 位址輸入正確
5. ✅ 瀏覽器控制台沒有錯誤訊息
