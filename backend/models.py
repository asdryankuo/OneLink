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
    content: str  # 可以是 Base64 或 Blob URL
    size: int
    mime_type: str


class FileChunkMetadata(BaseModel):
    """檔案分塊元資料"""
    transfer_id: str
    filename: str
    total_chunks: int
    file_size: int
    mime_type: str
    chunk_size: int = 64 * 1024  # 64KB


class FileChunkControl(BaseModel):
    """分塊傳輸控制訊息"""
    type: Literal["file_start", "file_end"]
    transfer_id: str
    sender_id: str
    timestamp: str
    metadata: Optional[FileChunkMetadata] = None


class FileProgressUpdate(BaseModel):
    """檔案傳輸進度更新"""
    type: Literal["file_progress"]
    transfer_id: str
    sender_id: str
    received_chunks: int
    total_chunks: int
    progress: float  # 0-100
    filename: str

