from pydantic import BaseModel
from typing import Literal, Optional
from datetime import datetime


class Message(BaseModel):
    """訊息資料模型"""
    type: Literal["text", "file", "system"]
    content: str
    timestamp: str
    sender_id: str
    filename: Optional[str] = None
    file_size: Optional[int] = None
    mime_type: Optional[str] = None


class FileData(BaseModel):
    """檔案資料模型"""
    filename: str
    content: str  # Base64 編碼
    size: int
    mime_type: str
