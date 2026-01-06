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
from models import Message, FileChunkControl, FileChunkMetadata, FileProgressUpdate

# 設定日誌
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI(title="OneLink API", version="1.0.0")

# CORS 配置
# 從環境變數讀取允許的來源,預設允許所有(開發環境)
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "*")
allowed_origins = ALLOWED_ORIGINS.split(",") if ALLOWED_ORIGINS != "*" else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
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
    """WebSocket 連線端點 - 支援文字訊息和二進位分塊傳輸"""
    await manager.connect(websocket, room_id)
    
    # 儲存進行中的檔案傳輸 {transfer_id: {chunks: [], metadata: {}, received_chunks: int}}
    file_transfers = {}
    
    try:
        while True:
            # 接收訊息（可能是文字或二進位）
            try:
                data = await websocket.receive()
            except Exception as e:
                logger.error(f"接收訊息錯誤: {e}")
                break
            
            # 處理文字訊息（JSON）
            if "text" in data:
                message_data = json.loads(data["text"])
                
                # 檢查是否為檔案傳輸控制訊息
                if message_data.get("type") in ["file_start", "file_end"]:
                    try:
                        control_msg = FileChunkControl(**message_data)
                        
                        if control_msg.type == "file_start":
                            # 初始化檔案接收
                            transfer_id = control_msg.transfer_id
                            file_transfers[transfer_id] = {
                                "chunks": [],
                                "metadata": control_msg.metadata,
                                "received_chunks": 0,
                                "sender_id": control_msg.sender_id
                            }
                            logger.info(f"開始接收檔案: {control_msg.metadata.filename}, "
                                      f"共 {control_msg.metadata.total_chunks} 塊, "
                                      f"大小: {control_msg.metadata.file_size / 1024:.2f}KB")
                        
                        elif control_msg.type == "file_end":
                            # 檔案傳輸完成
                            transfer_id = control_msg.transfer_id
                            if transfer_id in file_transfers:
                                transfer = file_transfers[transfer_id]
                                logger.info(f"檔案接收完成: {transfer['metadata'].filename}, "
                                          f"共接收 {transfer['received_chunks']} 塊")
                                
                                # 清理傳輸記錄
                                del file_transfers[transfer_id]
                        
                        # 廣播控制訊息給房間內所有人
                        await manager.broadcast(room_id, data["text"])
                    
                    except Exception as e:
                        logger.error(f"處理檔案控制訊息錯誤: {e}")
                        await websocket.send_text(json.dumps({
                            "type": "error",
                            "content": "檔案傳輸控制訊息錯誤",
                            "timestamp": datetime.now().isoformat(),
                            "sender_id": "system"
                        }))
                        continue
                
                else:
                    # 一般訊息（文字訊息、系統訊息等）
                    try:
                        message = Message(**message_data)
                        
                        # 廣播訊息給房間內所有人
                        await manager.broadcast(room_id, data["text"])
                        logger.info(f"房間 {room_id} 收到 {message.type} 訊息，來自 {message.sender_id}")
                    
                    except Exception as e:
                        logger.error(f"訊息格式錯誤: {e}")
                        await websocket.send_text(json.dumps({
                            "type": "error",
                            "content": "訊息格式錯誤",
                            "timestamp": datetime.now().isoformat(),
                            "sender_id": "system"
                        }))
                        continue
            
            # 處理二進位訊息(檔案分塊)
            elif "bytes" in data:
                chunk_data = data["bytes"]
                
                # 找到對應的傳輸(假設按順序接收)
                # 注意: 這裡簡化處理,假設同時只有一個檔案在傳輸
                # 實際應用中可能需要在分塊中包含 transfer_id
                if file_transfers:
                    # 取得最近開始的傳輸
                    transfer_id = list(file_transfers.keys())[-1]
                    transfer = file_transfers[transfer_id]
                    
                    transfer["chunks"].append(chunk_data)
                    transfer["received_chunks"] += 1
                    
                    # 廣播分塊給房間內其他人
                    await manager.broadcast_bytes(room_id, chunk_data, exclude_websocket=websocket)
                    
                    # 計算進度
                    progress = (transfer["received_chunks"] / transfer["metadata"].total_chunks) * 100
                    
                    # 每 10 塊或最後一塊發送進度更新
                    if transfer["received_chunks"] % 10 == 0 or transfer["received_chunks"] == transfer["metadata"].total_chunks:
                        # 發送進度更新訊息給所有人
                        progress_update = {
                            "type": "file_progress",
                            "transfer_id": transfer_id,
                            "sender_id": transfer["sender_id"],
                            "received_chunks": transfer["received_chunks"],
                            "total_chunks": transfer["metadata"].total_chunks,
                            "progress": round(progress, 1),
                            "filename": transfer["metadata"].filename
                        }
                        await manager.broadcast(room_id, json.dumps(progress_update))
                        logger.info(f"檔案接收進度: {transfer['metadata'].filename} - {progress:.1f}%")
                else:
                    logger.warning("收到分塊資料但沒有對應的傳輸記錄")

    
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
    # 設定 WebSocket 最大訊息大小為 150MB（略大於檔案限制）
    uvicorn.run(
        "main:app", 
        host="0.0.0.0", 
        port=port, 
        reload=True,
        ws_max_size=150 * 1024 * 1024,  # 150MB
        timeout_keep_alive=300  # 5 分鐘超時
    )
