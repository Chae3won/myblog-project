import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { ImageUpload } from '@/components/ImageUpload'
import { toast } from 'sonner'
import { generateSlug, parseTags } from '@/lib/utils'
import { ArrowLeft, Globe, Lock } from 'lucide-react'

export const WritePage = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [slug, setSlug] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // 제목이 변경되면 자동으로 slug 생성
  useEffect(() => {
    if (title) {
      const generatedSlug = generateSlug(title)
      setSlug(generatedSlug)
    } else {
      setSlug('')
    }
  }, [title])

  const handleSubmit = async () => {
    if (!user) {
      toast.error('로그인이 필요합니다.')
      navigate('/login')
      return
    }

    if (!title.trim()) {
      toast.error('제목을 입력해주세요.')
      return
    }

    if (!content.trim()) {
      toast.error('내용을 입력해주세요.')
      return
    }

    // 태그 파싱
    const tags = parseTags(tagInput)
    if (tagInput && tags.length === 0) {
      toast.error('올바른 형식으로 태그를 입력해주세요.')
      return
    }

    if (tags.length > 5) {
      toast.error('태그는 최대 5개까지 입력할 수 있습니다.')
      return
    }

    setLoading(true)

    try {
      // slug 중복 확인
      let finalSlug = slug
      const { data: existingPost } = await supabase
        .from('posts')
        .select('slug')
        .eq('slug', slug)
        .single()

      // 중복된 경우 랜덤 문자열 추가
      if (existingPost) {
        finalSlug = `${slug}-${Math.random().toString(36).substring(2, 8)}`
      }

      const { data, error } = await supabase
        .from('posts')
        .insert([
          {
            title: title.trim(),
            content: content.trim(),
            author_id: user.id,
            tags: tags.length > 0 ? tags : null,
            is_public: isPublic,
            slug: finalSlug,
            thumbnail_url: thumbnailUrl,
          },
        ])
        .select()
        .single()

      if (error) throw error

      toast.success('게시글이 발행되었습니다!')
      navigate(`/post/${data.id}`)
    } catch (error: any) {
      console.error('게시글 작성 오류:', error)
      toast.error('게시글 작성에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    if (title || content) {
      if (confirm('작성 중인 내용이 사라집니다. 정말 취소하시겠습니까?')) {
        navigate('/')
      }
    } else {
      navigate('/')
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50">
      {/* 상단 헤더 */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/')}
                disabled={loading}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                나가기
              </Button>
              <h1 className="text-xl font-bold">글쓰기</h1>
            </div>

            <div className="flex items-center gap-3">
              {/* 공개/비공개 스위치 */}
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
                {isPublic ? (
                  <Globe className="h-4 w-4 text-green-600" />
                ) : (
                  <Lock className="h-4 w-4 text-gray-600" />
                )}
                <span className="text-sm font-medium">
                  {isPublic ? '공개' : '비공개'}
                </span>
                <Switch
                  checked={isPublic}
                  onCheckedChange={setIsPublic}
                  disabled={loading}
                />
              </div>

              <Button
                variant="outline"
                onClick={handleCancel}
                disabled={loading}
              >
                취소
              </Button>
              <Button onClick={handleSubmit} disabled={loading}>
                {loading ? '발행 중...' : '발행하기'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 메인 에디터 */}
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-white rounded-lg shadow-sm border p-8">
          {/* 제목 입력 */}
          <div className="mb-6">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="제목을 입력하세요"
              className="w-full text-4xl font-bold placeholder-gray-300 focus:outline-none"
              disabled={loading}
            />
          </div>

          {/* 대표 이미지 업로드 */}
          <div className="mb-6">
            <ImageUpload
              value={thumbnailUrl}
              onChange={setThumbnailUrl}
              disabled={loading}
            />
          </div>

          {/* URL 미리보기 */}
          {slug && (
            <div className="mb-6 p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500 mb-1">URL 주소</p>
              <p className="text-sm font-mono text-gray-700">
                myblog.com/post/{slug}
              </p>
            </div>
          )}

          {/* 태그 입력 */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              태그 <span className="text-gray-400">(쉼표로 구분, 최대 5개)</span>
            </label>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="예: React, TypeScript, 웹개발"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              disabled={loading}
            />
            {tagInput && (
              <div className="mt-2 flex flex-wrap gap-2">
                {parseTags(tagInput).map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
                  >
                    #{tag}
                  </span>
                ))}
                {parseTags(tagInput).length > 5 && (
                  <span className="text-red-500 text-sm">
                    (최대 5개까지만 저장됩니다)
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 구분선 */}
          <div className="border-t my-6"></div>

          {/* 내용 입력 */}
          <div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="당신의 이야기를 들려주세요..."
              rows={20}
              className="w-full text-lg leading-relaxed placeholder-gray-300 focus:outline-none resize-none"
              disabled={loading}
            />
          </div>
        </div>

        {/* 안내 메시지 */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            {isPublic
              ? '이 글은 모든 사람에게 공개됩니다.'
              : '이 글은 나만 볼 수 있습니다.'}
          </p>
        </div>
      </div>
    </div>
  )
}
