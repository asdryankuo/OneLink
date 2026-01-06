import { useState } from 'react'
import './App.css'
import ChatRoom from './components/ChatRoom'
import { API_ENDPOINTS } from './config'

function App() {
  const [roomId, setRoomId] = useState<string>('')
  const [currentRoom, setCurrentRoom] = useState<string>('')
  const [isJoined, setIsJoined] = useState<boolean>(false)
  const [roomPassword, setRoomPassword] = useState<string>('')
  const [showPasswordInput, setShowPasswordInput] = useState<boolean>(false)
  const [joinPassword, setJoinPassword] = useState<string>('')
  const [needsPassword, setNeedsPassword] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(false)

  // 生成隨機房間代碼
  const generateRoomId = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let result = ''
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return result
  }

  const handleCreateRoom = async () => {
    const newRoomId = generateRoomId()
    setIsLoading(true)

    try {
      // 呼叫後端 API 建立房間並設定密碼
      const response = await fetch(API_ENDPOINTS.createRoom, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          room_id: newRoomId,
          password: roomPassword.trim()
        })
      })

      if (response.ok) {
        setRoomId(newRoomId)
        setCurrentRoom(newRoomId)
        setIsJoined(true)
        setRoomPassword('')
        setShowPasswordInput(false)
      } else {
        alert('建立房間失敗，請重試')
      }
    } catch (error) {
      console.error('建立房間錯誤:', error)
      alert('建立房間失敗，請檢查網路連線')
    } finally {
      setIsLoading(false)
    }
  }

  const checkRoomPassword = async (roomIdToCheck: string) => {
    try {
      const response = await fetch(API_ENDPOINTS.checkPassword(roomIdToCheck))
      const data = await response.json()
      setNeedsPassword(data.has_password)
      return data.has_password
    } catch (error) {
      console.error('檢查房間密碼錯誤:', error)
      return false
    }
  }

  const handleRoomIdChange = async (value: string) => {
    const upperValue = value.toUpperCase()
    setRoomId(upperValue)

    // 當輸入完整的 6 位數代碼時，檢查是否需要密碼
    if (upperValue.length === 6) {
      await checkRoomPassword(upperValue)
    } else {
      setNeedsPassword(false)
      setJoinPassword('')
    }
  }

  const handleJoinRoom = async () => {
    if (!roomId.trim()) return

    const upperRoomId = roomId.trim().toUpperCase()
    setIsLoading(true)

    try {
      // 先檢查房間是否需要密碼
      const hasPassword = await checkRoomPassword(upperRoomId)

      if (hasPassword) {
        // 驗證密碼
        const response = await fetch(API_ENDPOINTS.verifyPassword, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            room_id: upperRoomId,
            password: joinPassword
          })
        })

        if (!response.ok) {
          alert('密碼錯誤！請輸入正確的房間密碼。')
          setIsLoading(false)
          return
        }
      }

      // 密碼正確或無需密碼，加入房間
      setCurrentRoom(upperRoomId)
      setIsJoined(true)
      setJoinPassword('')
      setNeedsPassword(false)
    } catch (error) {
      console.error('加入房間錯誤:', error)
      alert('加入房間失敗，請檢查網路連線')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLeaveRoom = () => {
    setIsJoined(false)
    setCurrentRoom('')
    setRoomId('')
    setJoinPassword('')
    setNeedsPassword(false)
  }

  if (isJoined) {
    return <ChatRoom roomId={currentRoom} onLeave={handleLeaveRoom} />
  }

  return (
    <div className="app">
      <div className="welcome-container">
        <div className="welcome-card">
          <h1 className="logo">
            <span className="logo-icon">🔗</span>
            OneLink
          </h1>
          <p className="tagline">跨設備即時通訊，無需登入</p>

          <div className="action-section">
            <button
              className="btn btn-primary"
              onClick={handleCreateRoom}
              disabled={isLoading}
            >
              <span className="btn-icon">✨</span>
              {isLoading ? '建立中...' : '建立新房間'}
            </button>

            {/* 密碼設定選項 */}
            <div className="password-section">
              <label className="password-toggle">
                <input
                  type="checkbox"
                  checked={showPasswordInput}
                  onChange={(e) => setShowPasswordInput(e.target.checked)}
                />
                <span>🔒 設定房間密碼（可選）</span>
              </label>

              {showPasswordInput && (
                <input
                  type="password"
                  className="room-input password-input"
                  placeholder="輸入房間密碼"
                  value={roomPassword}
                  onChange={(e) => setRoomPassword(e.target.value)}
                  maxLength={20}
                />
              )}
            </div>

            <div className="divider">
              <span>或</span>
            </div>

            <div className="join-section">
              <input
                type="text"
                className="room-input"
                placeholder="輸入房間代碼"
                value={roomId}
                onChange={(e) => handleRoomIdChange(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleJoinRoom()}
                maxLength={6}
              />
              <button
                className="btn btn-secondary"
                onClick={handleJoinRoom}
                disabled={!roomId.trim() || isLoading}
              >
                {isLoading ? '加入中...' : '加入房間'}
              </button>
            </div>

            {/* 加入房間時的密碼輸入 */}
            {needsPassword && (
              <input
                type="password"
                className="room-input password-input"
                placeholder="此房間需要密碼"
                value={joinPassword}
                onChange={(e) => setJoinPassword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleJoinRoom()}
              />
            )}
          </div>

          <div className="features">
            <div className="feature">
              <span className="feature-icon">💬</span>
              <span>即時訊息</span>
            </div>
            <div className="feature">
              <span className="feature-icon">📁</span>
              <span>檔案傳輸</span>
            </div>
            <div className="feature">
              <span className="feature-icon">🔒</span>
              <span>密碼保護</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
