import { useState, useEffect, useRef } from 'react'
import MessageList from './MessageList'
import FileUpload from './FileUpload'

interface Message {
    type: 'text' | 'file' | 'system'
    content: string
    timestamp: string
    sender_id: string
    filename?: string
    file_size?: number
    mime_type?: string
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
    const senderId = useRef(Math.random().toString(36).substring(7))

    // WebSocket 連線
    useEffect(() => {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        const wsUrl = `${protocol}//${window.location.host}/ws/${roomId}`

        const websocket = new WebSocket(wsUrl)

        websocket.onopen = () => {
            console.log('WebSocket 連線成功')
            setIsConnected(true)
        }

        websocket.onmessage = (event) => {
            const message: Message = JSON.parse(event.data)
            setMessages((prev) => [...prev, message])

            // 更新線上人數（從系統訊息中解析）
            if (message.type === 'system' && message.content.includes('人在線')) {
                const match = message.content.match(/(\d+)\s*人在線/)
                if (match) {
                    setOnlineCount(parseInt(match[1]))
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

    // 發送檔案
    const sendFile = (filename: string, content: string, size: number, mimeType: string) => {
        if (!ws || !isConnected) return

        const message: Message = {
            type: 'file',
            content: content,
            timestamp: new Date().toISOString(),
            sender_id: senderId.current,
            filename: filename,
            file_size: size,
            mime_type: mimeType
        }

        ws.send(JSON.stringify(message))
    }

    // 複製房間代碼
    const copyRoomId = async () => {
        try {
            // 嘗試使用現代 Clipboard API
            await navigator.clipboard.writeText(roomId)
            alert('✅ 房間代碼已複製！')
        } catch (err) {
            // Fallback: 使用傳統方法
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
