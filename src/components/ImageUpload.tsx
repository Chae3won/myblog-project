import { useState, useRef, DragEvent, ChangeEvent } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import imageCompression from 'browser-image-compression'
import { Upload, X, Image as ImageIcon } from 'lucide-react'
import { Button } from './ui/button'

interface ImageUploadProps {
  value: string | null
  onChange: (url: string | null) => void
  disabled?: boolean
}

export const ImageUpload = ({ value, onChange, disabled = false }: ImageUploadProps) => {
  const { user } = useAuth()
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
  const MAX_SIZE = 5 * 1024 * 1024 // 5MB
  const MAX_WIDTH = 1920

  const validateFile = (file: File): boolean => {
    // 파일 타입 체크
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('jpg, png, gif, webp 파일만 업로드 가능합니다.')
      return false
    }

    // 파일 크기 체크
    if (file.size > MAX_SIZE) {
      toast.error('파일이 너무 큽니다. (최대 5MB)')
      return false
    }

    return true
  }

  const compressImage = async (file: File): Promise<File> => {
    const options = {
      maxSizeMB: 1,
      maxWidthOrHeight: MAX_WIDTH,
      useWebWorker: true,
      fileType: file.type as 'image/jpeg' | 'image/png' | 'image/webp',
    }

    try {
      const compressedFile = await imageCompression(file, options)
      return compressedFile
    } catch (error) {
      console.error('이미지 압축 실패:', error)
      return file
    }
  }

  const uploadImage = async (file: File) => {
    if (!user) {
      toast.error('로그인이 필요합니다.')
      return
    }

    if (!validateFile(file)) {
      return
    }

    setUploading(true)
    setProgress(0)

    try {
      // 이미지 압축
      setProgress(20)
      const compressedFile = await compressImage(file)
      
      setProgress(40)

      // 파일명 생성 (사용자 ID / 타임스탬프_랜덤)
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`

      setProgress(60)

      // Supabase Storage에 업로드
      const { data, error } = await supabase.storage
        .from('post-images')
        .upload(fileName, compressedFile, {
          cacheControl: '3600',
          upsert: false,
        })

      if (error) throw error

      setProgress(80)

      // Public URL 가져오기
      const { data: urlData } = supabase.storage
        .from('post-images')
        .getPublicUrl(data.path)

      setProgress(100)

      onChange(urlData.publicUrl)
      toast.success('이미지가 업로드되었습니다!')
    } catch (error: any) {
      console.error('이미지 업로드 실패:', error)
      toast.error('이미지 업로드에 실패했습니다.')
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  const handleDelete = async () => {
    if (!value || !user) return

    try {
      // URL에서 파일 경로 추출
      const url = new URL(value)
      const pathParts = url.pathname.split('/')
      const fileName = pathParts.slice(-2).join('/') // userId/filename

      // Storage에서 삭제
      const { error } = await supabase.storage
        .from('post-images')
        .remove([fileName])

      if (error) throw error

      onChange(null)
      toast.success('이미지가 삭제되었습니다.')
    } catch (error) {
      console.error('이미지 삭제 실패:', error)
      toast.error('이미지 삭제에 실패했습니다.')
    }
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!disabled && !uploading) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)

    if (disabled || uploading) return

    const files = e.dataTransfer.files
    if (files && files[0]) {
      uploadImage(files[0])
    }
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files[0]) {
      uploadImage(files[0])
    }
  }

  const handleClick = () => {
    if (!disabled && !uploading) {
      fileInputRef.current?.click()
    }
  }

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        대표 이미지 <span className="text-gray-400">(선택)</span>
      </label>

      {value ? (
        // 이미지 미리보기
        <div className="relative group">
          <img
            src={value}
            alt="대표 이미지"
            className="w-full h-64 object-cover rounded-lg border"
          />
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={handleDelete}
            disabled={disabled}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        // 업로드 영역
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleClick}
          className={`
            relative w-full h-64 border-2 border-dashed rounded-lg
            flex flex-col items-center justify-center
            cursor-pointer transition-colors
            ${isDragging ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-gray-400'}
            ${disabled || uploading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
            onChange={handleFileChange}
            className="hidden"
            disabled={disabled || uploading}
          />

          {uploading ? (
            // 업로드 중 진행률
            <div className="flex flex-col items-center gap-4 w-full px-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-sm text-gray-600">업로드 중... {progress}%</p>
            </div>
          ) : (
            <>
              {isDragging ? (
                <Upload className="h-12 w-12 text-primary mb-4" />
              ) : (
                <ImageIcon className="h-12 w-12 text-gray-400 mb-4" />
              )}
              <p className="text-sm text-gray-600 mb-1">
                {isDragging ? '여기에 놓으세요' : '이미지를 드래그하거나 클릭하세요'}
              </p>
              <p className="text-xs text-gray-400">
                JPG, PNG, GIF, WEBP (최대 5MB)
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
