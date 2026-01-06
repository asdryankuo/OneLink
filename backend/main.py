from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import json
import logging
from datetime import datetime
from pathlib import Path
import os
from typing import Optional

from connection_manager import manager
from models import Message

# 設定日誌
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI(title="OneLink API", version="1.0.0")

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 生產環境應該限制特定域名
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 檔案大小限制（100MB）
MAX_FILE_SIZE = int(os.getenv("MAX_FILE_SIZE", 100 * 1024 * 1024))


class RoomPasswordRequest(BaseModel):
    room_id: str
    password: str


class RoomPasswordVerify(BaseModel):
    room_id: str
    password: Optional[str] = None


@app.get("/health")
async def health_check():
    """健康檢查端點"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "active_rooms": len(manager.active_connections)
    }


@app.post("/api/room/create")
async def create_room(request: RoomPasswordRequest):
    """建立房間並設定密碼"""
    manager.set_room_password(request.room_id, request.password)
    return {
        "success": True,
        "room_id": request.room_id,
        "has_password": bool(request.password)
    }


@app.get("/api/room/{room_id}/has-password")
async def check_room_password(room_id: str):
    """檢查房間是否有密碼保護"""
    return {
        "room_id": room_id,
        "has_password": manager.has_password(room_id)
    }


@app.post("/api/room/verify")
async def verify_room_password(request: RoomPasswordVerify):
    """驗證房間密碼"""
    is_valid = manager.verify_room_password(request.room_id, request.password)
    
    if not is_valid:
        raise HTTPException(status_code=403, detail="密碼錯誤")
    
    return {
        "success": True,
        "room_id": request.room_id
    }


@app.websocket("/ws/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):
    """WebSocket 連線端點"""
    await manager.connect(websocket, room_id)
    
    try:
        while True:
            # 接收客戶端訊息
            data = await websocket.receive_text()
            message_data = json.loads(data)
            
            # 驗證訊息格式
            try:
                message = Message(**message_data)
            except Exception as e:
                logger.error(f"訊息格式錯誤: {e}")
                await websocket.send_text(json.dumps({
                    "type": "error",
                    "content": "訊息格式錯誤",
                    "timestamp": datetime.now().isoformat(),
                    "sender_id": "system"
                }))
                continue
            
            # 檢查檔案大小限制
            if message.type == "file" and message.file_size:
                if message.file_size > MAX_FILE_SIZE:
                    await websocket.send_text(json.dumps({
                        "type": "error",
                        "content": f"檔案大小超過限制（最大 {MAX_FILE_SIZE / 1024 / 1024}MB）",
                        "timestamp": datetime.now().isoformat(),
                        "sender_id": "system"
                    }))
                    continue
            
            # 廣播訊息給房間內所有人（包括發送者）
            await manager.broadcast(room_id, data)
            
            logger.info(f"房間 {room_id} 收到 {message.type} 訊息，來自 {message.sender_id}")
    
    except WebSocketDisconnect:
        manager.disconnect(websocket, room_id)
        logger.info(f"WebSocket 斷線: 房間 {room_id}")
        
        # 通知其他人有人離開
        remaining = manager.get_room_size(room_id)
        if remaining > 0:
            await manager.broadcast_system_message(
                room_id,
                f"有成員離開房間（目前 {remaining} 人在線）"
            )
    
    except Exception as e:
        logger.error(f"WebSocket 錯誤: {e}")
        manager.disconnect(websocket, room_id)


# 提供前端靜態檔案（生產環境）
static_path = Path(__file__).parent.parent / "frontend" / "dist"
if static_path.exists():
    app.mount("/assets", StaticFiles(directory=static_path / "assets"), name="assets")
    
    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        """提供前端應用程式"""
        file_path = static_path / full_path
        if file_path.is_file():
            return FileResponse(file_path)
        # SPA fallback - 所有路由都返回 index.html
        return FileResponse(static_path / "index.html")


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
