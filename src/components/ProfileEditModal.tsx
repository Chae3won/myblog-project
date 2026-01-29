import { useState, useRef, useEffect, DragEvent, ChangeEvent } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import imageCompression from 'browser-image-compression'
import { Camera, X, Upload } from 'lucide-react'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog'
import { Switch } from './ui/switch'

interface ProfileEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const ProfileEditModal = ({ open, onOpenChange }: ProfileEditModalProps) => {
  const { user, profile, refreshProfile } = useAuth()
  const [nickname, setNickname] = useState(profile?.nickname || '')
  const [bio, setBio] = useState(profile?.bio || '')
  const [emailPublic, setEmailPublic] = useState(profile?.email_public || false)
  const [previewImage, setPreviewImage] = useState<string | null>(profile?.avatar_url || null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 모달이 열릴 때 프로필 정보 초기화
  useEffect(() => {
    if (open && profile) {
      setNickname(profile.nickname || '')
      setBio(profile.bio || '')
      setEmailPublic(profile.email_public || false)
      setPreviewImage(profile.avatar_url || null)
      setImageFile(null)
    }
  }, [open, profile])

  const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  const MAX_SIZE = 5 * 1024 * 1024 // 5MB

  const validateImage = (file: File): boolean => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('JPG, PNG, WEBP 파일만 업로드 가능합니다.')
      return false
    }

    if (file.size > MAX_SIZE) {
      toast.error('파일이 너무 큽니다. (최대 5MB)')
      return false
    }

    return true
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!validateImage(file)) return

    setImageFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setPreviewImage(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)

    const file = e.dataTransfer.files[0]
    if (!file) return

    if (!validateImage(file)) return

    setImageFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setPreviewImage(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveImage = () => {
    setImageFile(null)
    setPreviewImage(profile?.avatar_url || null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSave = async () => {
    if (bio.length > 200) {
      toast.error('자기소개는 200자 이내로 작성해주세요.')
      return
    }

    if (nickname && nickname.length > 20) {
      toast.error('닉네임은 20자 이내로 작성해주세요.')
      return
    }

    setSaving(true)

    try {
      let avatarUrl = profile?.avatar_url

      // 이미지 업로드
      if (imageFile) {
        // 이미지 압축
        const compressedFile = await imageCompression(imageFile, {
          maxSizeMB: 1,
          maxWidthOrHeight: 512,
          useWebWorker: true,
        })

        // 파일명 생성
        const fileExt = imageFile.name.split('.').pop()
        const fileName = `${user?.id}/avatar.${fileExt}`

        // 기존 프로필 이미지 삭제
        if (profile?.avatar_url) {
          const oldPath = profile.avatar_url.split('/').slice(-2).join('/')
          await supabase.storage.from('post-images').remove([oldPath])
        }

        // Storage에 업로드
        const { data, error } = await supabase.storage
          .from('post-images')
          .upload(fileName, compressedFile, {
            cacheControl: '3600',
            upsert: true,
          })

        if (error) throw error

        // Public URL 가져오기
        const { data: urlData } = supabase.storage
          .from('post-images')
          .getPublicUrl(data.path)

        avatarUrl = urlData.publicUrl
      }

      // Profiles 테이블 업데이트
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          nickname: nickname || null,
          bio: bio || null,
          email_public: emailPublic,
          avatar_url: avatarUrl,
        })
        .eq('id', user?.id)

      if (updateError) throw updateError

      await refreshProfile()
      toast.success('프로필이 수정되었습니다')
      onOpenChange(false)
    } catch (error: any) {
      console.error('프로필 업데이트 실패:', error)
      toast.error('프로필 업데이트에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>프로필 편집</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* 프로필 사진 */}
          <div>
            <label className="block text-sm font-medium mb-3">프로필 사진</label>
            
            {/* 현재 사진 미리보기 */}
            {previewImage ? (
              <div className="relative w-32 h-32 mx-auto mb-4">
                <img
                  src={previewImage}
                  alt="프로필 미리보기"
                  className="w-32 h-32 rounded-full object-cover border-4 border-gray-200"
                />
                {imageFile && (
                  <button
                    onClick={handleRemoveImage}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center border-4 border-gray-300 mx-auto mb-4">
                <Camera className="h-12 w-12 text-gray-400" />
              </div>
            )}

            {/* 업로드 영역 */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`
                relative w-full h-32 border-2 border-dashed rounded-lg
                flex flex-col items-center justify-center
                cursor-pointer transition-colors
                ${isDragging ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-gray-400'}
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {isDragging ? (
                <Upload className="h-8 w-8 text-primary mb-2" />
              ) : (
                <Camera className="h-8 w-8 text-gray-400 mb-2" />
              )}
              <p className="text-sm text-gray-600 mb-1">
                {isDragging ? '여기에 놓으세요' : '사진을 드래그하거나 클릭하세요'}
              </p>
              <p className="text-xs text-gray-400">
                JPG, PNG, WEBP (최대 5MB)
              </p>
            </div>
          </div>

          {/* 닉네임 */}
          <div>
            <label className="block text-sm font-medium mb-2">닉네임</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="닉네임을 입력하세요"
              maxLength={20}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              disabled={saving}
            />
            <p className="text-xs text-gray-500 mt-1 text-right">
              {nickname.length}/20
            </p>
          </div>

          {/* 한 줄 소개 */}
          <div>
            <label className="block text-sm font-medium mb-2">한 줄 소개</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="간단한 자기소개를 작성해주세요"
              rows={4}
              maxLength={200}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              disabled={saving}
            />
            <p className="text-xs text-gray-500 mt-1 text-right">
              {bio.length}/200
            </p>
          </div>

          {/* 이메일 공개 여부 */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <p className="font-medium">이메일 공개</p>
              <p className="text-sm text-gray-500">
                다른 사용자에게 이메일을 공개합니다
              </p>
            </div>
            <Switch
              checked={emailPublic}
              onCheckedChange={setEmailPublic}
              disabled={saving}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            취소
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? '저장 중...' : '저장'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
