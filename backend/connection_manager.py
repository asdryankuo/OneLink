from fastapi import WebSocket
from typing import Dict, List, Optional
import json
import logging
from datetime import datetime

logger = logging.getLogger(__name__)


class ConnectionManager:
    """WebSocket 連線管理器"""
    
    def __init__(self):
        # 儲存每個房間的連線列表 {room_id: [websocket1, websocket2, ...]}
        self.active_connections: Dict[str, List[WebSocket]] = {}
        # 儲存每個房間的密碼 {room_id: password}
        self.room_passwords: Dict[str, str] = {}
    
    def set_room_password(self, room_id: str, password: str):
        """設定房間密碼"""
        if password:
            self.room_passwords[room_id] = password
            logger.info(f"房間 {room_id} 已設定密碼保護")
    
    def verify_room_password(self, room_id: str, password: Optional[str]) -> bool:
        """驗證房間密碼"""
        # 如果房間沒有密碼，直接通過
        if room_id not in self.room_passwords:
            return True
        
        # 如果房間有密碼，檢查提供的密碼是否正確
        return self.room_passwords.get(room_id) == password
    
    def has_password(self, room_id: str) -> bool:
        """檢查房間是否有密碼保護"""
        return room_id in self.room_passwords
    
    async def connect(self, websocket: WebSocket, room_id: str):
        """建立新連線並加入房間"""
        await websocket.accept()
        
        if room_id not in self.active_connections:
            self.active_connections[room_id] = []
        
        self.active_connections[room_id].append(websocket)
        current_count = len(self.active_connections[room_id])
        logger.info(f"新連線加入房間 {room_id}，目前人數: {current_count}")
        
        # 發送歡迎訊息給新加入的使用者（包含當前人數）
        welcome_message = {
            "type": "system",
            "content": f"歡迎加入房間！目前 {current_count} 人在線",
            "timestamp": datetime.now().isoformat(),
            "sender_id": "system"
        }
        await websocket.send_text(json.dumps(welcome_message))
        
        # 通知其他人有新成員加入
        if current_count > 1:
            await self.broadcast_system_message(
                room_id, 
                f"有新成員加入房間（目前 {current_count} 人在線）",
                exclude_websocket=websocket
            )
    
    def disconnect(self, websocket: WebSocket, room_id: str):
        """斷開連線並從房間移除"""
        if room_id in self.active_connections:
            if websocket in self.active_connections[room_id]:
                self.active_connections[room_id].remove(websocket)
                logger.info(f"連線離開房間 {room_id}，剩餘人數: {len(self.active_connections[room_id])}")
            
            # 如果房間沒人了，清除房間和密碼
            if len(self.active_connections[room_id]) == 0:
                del self.active_connections[room_id]
                # 同時清除房間密碼
                if room_id in self.room_passwords:
                    del self.room_passwords[room_id]
                logger.info(f"房間 {room_id} 已清空")
    
    async def broadcast(self, room_id: str, message: str, exclude_websocket: WebSocket = None):
        """向房間內所有連線廣播訊息"""
        if room_id not in self.active_connections:
            return
        
        disconnected = []
        for connection in self.active_connections[room_id]:
            # 排除特定連線（例如發送者自己）
            if exclude_websocket and connection == exclude_websocket:
                continue
            
            try:
                await connection.send_text(message)
            except Exception as e:
                logger.error(f"發送訊息失敗: {e}")
                disconnected.append(connection)
        
        # 清理斷線的連線
        for connection in disconnected:
            self.disconnect(connection, room_id)
    
    async def broadcast_system_message(self, room_id: str, content: str, exclude_websocket: WebSocket = None):
        """廣播系統訊息"""
        system_message = {
            "type": "system",
            "content": content,
            "timestamp": datetime.now().isoformat(),
            "sender_id": "system"
        }
        await self.broadcast(room_id, json.dumps(system_message), exclude_websocket)
    
    async def broadcast_bytes(self, room_id: str, data: bytes, exclude_websocket: WebSocket = None):
        """向房間內所有連線廣播二進位資料（用於檔案分塊）"""
        if room_id not in self.active_connections:
            return
        
        disconnected = []
        for connection in self.active_connections[room_id]:
            # 排除特定連線（例如發送者自己）
            if exclude_websocket and connection == exclude_websocket:
                continue
            
            try:
                await connection.send_bytes(data)
            except Exception as e:
                logger.error(f"發送二進位資料失敗: {e}")
                disconnected.append(connection)
        
        # 清理斷線的連線
        for connection in disconnected:
            self.disconnect(connection, room_id)

    
    def get_room_size(self, room_id: str) -> int:
        """取得房間內的連線數量"""
        if room_id not in self.active_connections:
            return 0
        return len(self.active_connections[room_id])


# 全域連線管理器實例
manager = ConnectionManager()
