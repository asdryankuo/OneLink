import { useEffect, useRef } from 'react'

interface Message {
    type: 'text' | 'file' | 'system'
    content: string
    timestamp: string
    sender_id: string
    filename?: string
    file_size?: number
    mime_type?: string
}

interface MessageListProps {
    messages: Message[]
    currentUserId: string
}

function MessageList({ messages, currentUserId }: MessageListProps) {
    const messagesEndRef = useRef<HTMLDivElement>(null)

    // 自動捲動到最新訊息
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const formatTime = (timestamp: string) => {
        const date = new Date(timestamp)
        return date.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })
    }

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return bytes + ' B'
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
    }

    const downloadFile = (content: string, filename: string, mimeType: string) => {
        const link = document.createElement('a')
        link.href = `data:${mimeType};base64,${content}`
        link.download = filename
        link.click()
    }

    return (
        <div className="message-list">
            {messages.length === 0 && (
                <div className="empty-state">
                    <p>👋 開始對話吧！</p>
                    <p className="empty-hint">在此房間內的所有設備都會即時收到訊息</p>
                </div>
            )}

            {messages.map((msg, index) => {
                if (msg.type === 'system') {
                    return (
                        <div key={index} className="message system-message">
                            <span className="system-text">{msg.content}</span>
                        </div>
                    )
                }

                const isOwn = msg.sender_id === currentUserId

                if (msg.type === 'file') {
                    return (
                        <div key={index} className={`message ${isOwn ? 'own-message' : 'other-message'}`}>
                            <div className="message-bubble file-message">
                                <div className="file-info">
                                    <span className="file-icon">📎</span>
                                    <div className="file-details">
                                        <div className="file-name">{msg.filename}</div>
                                        <div className="file-size">{formatFileSize(msg.file_size || 0)}</div>
                                    </div>
                                </div>
                                <button
                                    className="btn btn-download"
                                    onClick={() => downloadFile(msg.content, msg.filename!, msg.mime_type!)}
                                >
                                    下載
                                </button>
                            </div>
                            <div className="message-time">{formatTime(msg.timestamp)}</div>
                        </div>
                    )
                }

                return (
                    <div key={index} className={`message ${isOwn ? 'own-message' : 'other-message'}`}>
                        <div className="message-bubble">
                            {msg.content}
                        </div>
                        <div className="message-time">{formatTime(msg.timestamp)}</div>
                    </div>
                )
            })}

            <div ref={messagesEndRef} />
        </div>
    )
}

export default MessageList
