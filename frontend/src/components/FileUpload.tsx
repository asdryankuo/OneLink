import { useRef, useState } from 'react'

interface FileUploadProps {
    onFileSelect: (filename: string, content: string, size: number, mimeType: string) => void
    disabled?: boolean
}

function FileUpload({ onFileSelect, disabled }: FileUploadProps) {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isDragging, setIsDragging] = useState(false)

    const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            processFile(file)
        }
    }

    const processFile = (file: File) => {
        if (file.size > MAX_FILE_SIZE) {
            alert(`檔案大小超過限制（最大 ${MAX_FILE_SIZE / 1024 / 1024}MB）`)
            return
        }

        const reader = new FileReader()
        reader.onload = (e) => {
            const base64 = e.target?.result as string
            // 移除 data URL 前綴，只保留 base64 內容
            const base64Content = base64.split(',')[1]
            onFileSelect(file.name, base64Content, file.size, file.type)
        }
        reader.readAsDataURL(file)

        // 重置 input
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)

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
                disabled={disabled}
            />
            <button
                className="btn btn-file"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                title="上傳檔案（或拖放檔案）"
            >
                <span className={isDragging ? 'file-icon dragging' : 'file-icon'}>📎</span>
            </button>
        </>
    )
}

export default FileUpload
