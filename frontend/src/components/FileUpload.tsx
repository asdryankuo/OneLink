import { useRef, useState } from 'react'

interface FileUploadProps {
    onFileSelect: (file: File) => void
    disabled?: boolean
}

function FileUpload({ onFileSelect, disabled }: FileUploadProps) {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [isUploading, setIsUploading] = useState(false)

    const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            processFile(file)
        }
    }

    const processFile = async (file: File) => {
        // 檢查檔案大小
        if (file.size > MAX_FILE_SIZE) {
            alert(`❌ 檔案大小超過限制（最大 ${MAX_FILE_SIZE / 1024 / 1024}MB）`)
            return
        }

        setIsUploading(true)

        try {
            // 顯示檔案大小
            const sizeInMB = (file.size / 1024 / 1024).toFixed(2)
            console.log(`準備傳送檔案: ${file.name} (${sizeInMB}MB)`)

            // 直接傳遞 File 物件,不再進行 base64 轉換
            onFileSelect(file)

        } catch (error) {
            console.error('檔案處理錯誤:', error)
            alert('❌ 檔案處理失敗，請重試')
        } finally {
            setIsUploading(false)

            // 重置 input
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
        }
    }

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        if (!disabled && !isUploading) {
            setIsDragging(true)
        }
    }

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)

        if (disabled || isUploading) return

        const file = e.dataTransfer.files[0]
        if (file) {
            processFile(file)
        }
    }

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                style={{ display: 'none' }}
                onChange={handleFileChange}
                disabled={disabled || isUploading}
            />
            <button
                className="btn btn-file"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || isUploading}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                title={isUploading ? "上傳中..." : "上傳檔案（或拖放檔案）"}
            >
                <span className={isDragging ? 'file-icon dragging' : 'file-icon'}>
                    {isUploading ? '⏳' : '📎'}
                </span>
            </button>
        </>
    )
}

export default FileUpload

