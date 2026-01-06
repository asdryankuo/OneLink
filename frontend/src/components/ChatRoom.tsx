import { useState, useEffect, useRef } from 'react'
import MessageList from './MessageList'
import FileUpload from './FileUpload'
import { getWebSocketUrl } from '../config'

interface Message {
    type: 'text' | 'file' | 'system'
    content: string
    timestamp: string
    sender_id: string
    filename?: string
    file_size?: number
    mime_type?: string
}

interface FileTransfer {
    chunks: Blob[]
    metadata: {
        filename: string
        total_chunks: number
        file_size: number
        mime_type: string
    }
    received_chunks: number
    sender_id: string
}

interface TransferProgress {
    filename: string
    progress: number  // 0-100
    type: 'upload' | 'download'
}

interface ChatRoomProps {
    roomId: string
    onLeave: () => void
}

function ChatRoom({ roomId, onLeave }: ChatRoomProps) {
    const [messages, setMessages] = useState<Message[]>([])
    const [inputMessage, setInputMessage] = useState('')
    const [ws, setWs] = useState<WebSocket | null>(null)
    const [isConnected, setIsConnected] = useState(false)
    const [onlineCount, setOnlineCount] = useState(1)
    const [uploadProgress, setUploadProgress] = useState<TransferProgress | null>(null)
    const [downloadProgress, setDownloadProgress] = useState<TransferProgress | null>(null)
    const senderId = useRef(Math.random().toString(36).substring(7))

    // 儲存進行中的檔案傳輸
    const fileTransfers = useRef<Map<string, FileTransfer>>(new Map())

    // WebSocket 連線
    useEffect(() => {
        const wsUrl = getWebSocketUrl(roomId)
        const websocket = new WebSocket(wsUrl)

        // 設定二進位資料類型為 blob
        websocket.binaryType = 'blob'

        websocket.onopen = () => {
            console.log('WebSocket 連線成功')
            setIsConnected(true)
        }

        websocket.onmessage = async (event) => {
            // 處理文字訊息（JSON）
            if (typeof event.data === 'string') {
                const message = JSON.parse(event.data)

                // 檢查是否為檔案傳輸控制訊息
                if (message.type === 'file_start') {
                    // 初始化檔案接收
                    const transferId = message.transfer_id
                    fileTransfers.current.set(transferId, {
                        chunks: [],
                        metadata: message.metadata,
                        received_chunks: 0,
                        sender_id: message.sender_id
                    })

                    // 只有當訊息不是自己發送的時候才顯示下載進度
                    if (message.sender_id !== senderId.current) {
                        setDownloadProgress({
                            filename: message.metadata.filename,
                            progress: 0,
                            type: 'download'
                        })
                    }

                    console.log(`開始接收檔案: ${message.metadata.filename}`)

                } else if (message.type === 'file_end') {
                    // 檔案傳輸完成，組裝檔案
                    const transferId = message.transfer_id
                    const transfer = fileTransfers.current.get(transferId)

                    if (transfer) {
                        // 組裝所有分塊
                        const blob = new Blob(transfer.chunks, { type: transfer.metadata.mime_type })
                        const blobUrl = URL.createObjectURL(blob)

                        // 新增檔案訊息到列表
                        const fileMessage: Message = {
                            type: 'file',
                            content: blobUrl,  // 儲存 Blob URL 而非 base64
                            timestamp: message.timestamp,
                            sender_id: message.sender_id,
                            filename: transfer.metadata.filename,
                            file_size: transfer.metadata.file_size,
                            mime_type: transfer.metadata.mime_type
                        }

                        setMessages((prev) => [...prev, fileMessage])
                        console.log(`檔案接收完成: ${transfer.metadata.filename}`)

                        // 清除對應的進度
                        if (message.sender_id === senderId.current) {
                            // 自己發送的檔案,清除上傳進度
                            setUploadProgress(null)
                        } else {
                            // 別人發送的檔案,清除下載進度
                            setDownloadProgress(null)
                        }

                        // 清理傳輸記錄
                        fileTransfers.current.delete(transferId)
                    }

                } else if (message.type === 'file_progress') {
                    // 處理後端發送的進度更新
                    if (message.sender_id === senderId.current) {
                        // 自己發送的檔案,更新上傳進度(顯示後端處理進度)
                        setUploadProgress({
                            filename: message.filename,
                            progress: Math.round(message.progress),
                            type: 'upload'
                        })
                    } else {
                        // 別人發送的檔案,更新下載進度
                        setDownloadProgress({
                            filename: message.filename,
                            progress: Math.round(message.progress),
                            type: 'download'
                        })
                    }

                } else {
                    // 一般訊息（文字、系統訊息）
                    setMessages((prev) => [...prev, message])

                    // 更新線上人數
                    if (message.type === 'system' && message.content.includes('人在線')) {
                        const match = message.content.match(/(\d+)\s*人在線/)
                        if (match) {
                            setOnlineCount(parseInt(match[1]))
                        }
                    }
                }

            }
            // 處理二進位訊息（檔案分塊）
            else if (event.data instanceof Blob) {
                // 找到對應的傳輸（假設按順序接收最近的一個）
                const transfers = Array.from(fileTransfers.current.entries())
                if (transfers.length > 0) {
                    const [, transfer] = transfers[transfers.length - 1]

                    // 儲存分塊
                    transfer.chunks.push(event.data)
                    transfer.received_chunks += 1

                    // 進度更新由後端的 file_progress 訊息處理
                    // 不再在這裡計算和更新進度
                }
            }
        }

        websocket.onerror = (error) => {
            console.error('WebSocket 錯誤:', error)
        }

        websocket.onclose = () => {
            console.log('WebSocket 連線關閉')
            setIsConnected(false)
        }

        setWs(websocket)

        return () => {
            websocket.close()
            // 清理所有 Blob URLs
            messages.forEach(msg => {
                if (msg.type === 'file' && msg.content.startsWith('blob:')) {
                    URL.revokeObjectURL(msg.content)
                }
            })
        }
    }, [roomId])

    // 發送文字訊息
    const sendMessage = () => {
        if (!inputMessage.trim() || !ws || !isConnected) return

        const message: Message = {
            type: 'text',
            content: inputMessage,
            timestamp: new Date().toISOString(),
            sender_id: senderId.current
        }

        ws.send(JSON.stringify(message))
        setInputMessage('')
    }

    // 發送檔案（使用分塊傳輸）
    const sendFile = async (file: File) => {
        if (!ws || !isConnected) return

        const CHUNK_SIZE = 64 * 1024 // 64KB
        const totalChunks = Math.ceil(file.size / CHUNK_SIZE)
        const transferId = `${senderId.current}-${Date.now()}-${Math.random().toString(36).substring(7)}`

        console.log(`開始傳送檔案: ${file.name}, 共 ${totalChunks} 塊`)

        // 初始化上傳進度
        setUploadProgress({
            filename: file.name,
            progress: 0,
            type: 'upload'
        })

        // 1. 發送開始訊息
        const startMessage = {
            type: 'file_start',
            transfer_id: transferId,
            sender_id: senderId.current,
            timestamp: new Date().toISOString(),
            metadata: {
                transfer_id: transferId,
                filename: file.name,
                total_chunks: totalChunks,
                file_size: file.size,
                mime_type: file.type || 'application/octet-stream',
                chunk_size: CHUNK_SIZE
            }
        }
        ws.send(JSON.stringify(startMessage))

        // 2. 逐塊發送
        for (let i = 0; i < totalChunks; i++) {
            const start = i * CHUNK_SIZE
            const end = Math.min(start + CHUNK_SIZE, file.size)
            const chunk = file.slice(start, end)

            // 轉換為 ArrayBuffer 並發送
            const arrayBuffer = await chunk.arrayBuffer()
            ws.send(arrayBuffer)

            // 進度更新由後端的 file_progress 訊息處理
            // 不再在這裡計算和更新進度

            // 記錄進度 (僅用於 console)
            if ((i + 1) % 10 === 0 || i === totalChunks - 1) {
                const progress = ((i + 1) / totalChunks) * 100
                console.log(`傳送進度: ${file.name} - ${progress.toFixed(1)}%`)
            }

            // 加入小延遲,避免 WebSocket 緩衝區溢出
            // 每 10 塊延遲一次,避免過度延遲
            if ((i + 1) % 10 === 0 && i < totalChunks - 1) {
                await new Promise(resolve => setTimeout(resolve, 10))
            }
        }



        // 3. 發送結束訊息
        const endMessage = {
            type: 'file_end',
            transfer_id: transferId,
            sender_id: senderId.current,
            timestamp: new Date().toISOString()
        }
        ws.send(JSON.stringify(endMessage))

        // 不再立即清除上傳進度,等待收到 file_end 訊息時才清除
        // setUploadProgress(null) // 移除這行

        console.log(`檔案傳送完成: ${file.name}`)
    }

    // 複製房間代碼
    const copyRoomId = async () => {
        try {
            await navigator.clipboard.writeText(roomId)
            alert('✅ 房間代碼已複製！')
        } catch (err) {
            const textArea = document.createElement('textarea')
            textArea.value = roomId
            textArea.style.position = 'fixed'
            textArea.style.left = '-999999px'
            document.body.appendChild(textArea)
            textArea.select()

            try {
                document.execCommand('copy')
                alert('✅ 房間代碼已複製！')
            } catch (error) {
                console.error('複製失敗:', error)
                alert('❌ 複製失敗，請手動複製代碼：' + roomId)
            }

            document.body.removeChild(textArea)
        }
    }

    return (
        <div className="chat-room">
            <div className="chat-header">
                <div className="room-info">
                    <h2>OneLink</h2>
                    <div className="room-code" onClick={copyRoomId}>
                        <span className="code-label">房間代碼:</span>
                        <span className="code-value">{roomId}</span>
                        <span className="copy-icon">📋</span>
                    </div>
                </div>
                <div className="header-actions">
                    <div className="online-status">
                        <span className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`}></span>
                        <span>{onlineCount} 人在線</span>
                    </div>
                    <button className="btn btn-leave" onClick={onLeave}>
                        離開房間
                    </button>
                </div>
            </div>

            <MessageList messages={messages} currentUserId={senderId.current} />

            {/* 傳輸進度顯示 */}
            {(uploadProgress || downloadProgress) && (
                <div className="transfer-progress">
                    {uploadProgress && (
                        <div className="progress-item">
                            <div className="progress-info">
                                <span className="progress-icon">⬆️</span>
                                <span className="progress-filename">{uploadProgress.filename}</span>
                                <span className="progress-percent">{uploadProgress.progress}%</span>
                            </div>
                            <div className="progress-bar">
                                <div
                                    className="progress-fill upload"
                                    style={{ width: `${uploadProgress.progress}%` }}
                                ></div>
                            </div>
                        </div>
                    )}
                    {downloadProgress && (
                        <div className="progress-item">
                            <div className="progress-info">
                                <span className="progress-icon">⬇️</span>
                                <span className="progress-filename">{downloadProgress.filename}</span>
                                <span className="progress-percent">{downloadProgress.progress}%</span>
                            </div>
                            <div className="progress-bar">
                                <div
                                    className="progress-fill download"
                                    style={{ width: `${downloadProgress.progress}%` }}
                                ></div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            <div className="chat-input-container">
                <FileUpload onFileSelect={sendFile} disabled={!isConnected} />
                <input
                    type="text"
                    className="message-input"
                    placeholder={isConnected ? "輸入訊息..." : "連線中..."}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    disabled={!isConnected}
                />
                <button
                    className="btn btn-send"
                    onClick={sendMessage}
                    disabled={!isConnected || !inputMessage.trim()}
                >
                    發送
                </button>
            </div>
        </div>
    )
}

export default ChatRoom

