// API 配置
// 根據環境自動選擇 API 端點

const isDevelopment = import.meta.env.DEV
const apiUrl = import.meta.env.VITE_API_URL || ''

// 開發環境:使用相對路徑(假設前後端在同一 host)
// 生產環境:使用環境變數中的 Cloud Run URL
export const API_BASE_URL = isDevelopment ? '' : apiUrl

// WebSocket URL
// 開發環境:使用當前 host
// 生產環境:使用 Cloud Run URL
export const getWebSocketUrl = (roomId: string): string => {
    if (isDevelopment) {
        // 開發環境:使用相對路徑
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        return `${protocol}//${window.location.host}/ws/${roomId}`
    } else {
        // 生產環境:使用 Cloud Run URL
        const wsUrl = apiUrl.replace('https://', 'wss://').replace('http://', 'ws://')
        return `${wsUrl}/ws/${roomId}`
    }
}

// API 端點
export const API_ENDPOINTS = {
    createRoom: `${API_BASE_URL}/api/room/create`,
    checkPassword: (roomId: string) => `${API_BASE_URL}/api/room/${roomId}/has-password`,
    verifyPassword: `${API_BASE_URL}/api/room/verify`,
    health: `${API_BASE_URL}/health`,
}
