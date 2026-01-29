import { useState, useRef, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from './ui/button'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'

interface CommentInputProps {
  postId: string
  parentId?: string | null
  onSuccess?: () => void
  placeholder?: string
  autoFocus?: boolean
  onCancel?: () => void
  mentionTo?: string | null
}

export const CommentInput = ({
  postId,
  parentId = null,
  onSuccess,
  placeholder = '댓글을 입력하세요...',
  autoFocus = false,
  onCancel,
  mentionTo = null,
}: CommentInputProps) => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const MAX_LENGTH = 1000

  // 멘션 초기화
  useEffect(() => {
    if (mentionTo) {
      setContent(`@${mentionTo} `)
    }
  }, [mentionTo])

  // 자동 높이 조절
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
    }
  }, [content])

  // 자동 포커스
  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [autoFocus])

  const handleSubmit = async () => {
    if (!user) {
      toast.error('로그인이 필요합니다.')
      navigate('/login')
      return
    }

    if (!content.trim()) {
      toast.error('댓글 내용을 입력해주세요.')
      return
    }

    if (content.length > MAX_LENGTH) {
      toast.error(`댓글은 최대 ${MAX_LENGTH}자까지 입력 가능합니다.`)
      return
    }

    setSubmitting(true)

    try {
      const { error } = await supabase.from('comments').insert([
        {
          post_id: postId,
          user_id: user.id,
          parent_id: parentId,
          content: content.trim(),
        },
      ])

      if (error) throw error

      setContent('')
      toast.success(parentId ? '답글이 작성되었습니다!' : '댓글이 작성되었습니다!')
      onSuccess?.()
    } catch (error: any) {
      console.error('댓글 작성 오류:', error)
      toast.error('댓글 작성에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!user) {
    return (
      <div className="bg-gray-50 border rounded-lg p-6 text-center">
        <p className="text-gray-600 mb-4">댓글을 쓰려면 로그인 하세요</p>
        <Button onClick={() => navigate('/login')}>로그인</Button>
      </div>
    )
  }

  return (
    <div className="bg-white border rounded-lg p-4">
      <div className="flex items-start gap-3">
        {/* 프로필 이미지 */}
        <div className="flex-shrink-0">
          {user && (
            <img
              src={
                user.user_metadata?.avatar_url ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`
              }
              alt="프로필"
              className="w-10 h-10 rounded-full"
            />
          )}
        </div>

        <div className="flex-1">
          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            className="w-full p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary min-h-[80px]"
            disabled={submitting}
            maxLength={MAX_LENGTH}
          />

          {/* 하단 바 */}
          <div className="flex items-center justify-between mt-2">
            <span
              className={`text-sm ${
                content.length > MAX_LENGTH * 0.9 ? 'text-red-500' : 'text-gray-500'
              }`}
            >
              {content.length} / {MAX_LENGTH}
            </span>

            <div className="flex gap-2">
              {onCancel && (
                <Button variant="ghost" size="sm" onClick={onCancel} disabled={submitting}>
                  취소
                </Button>
              )}
              <Button onClick={handleSubmit} disabled={submitting || !content.trim()}>
                {submitting ? '작성 중...' : parentId ? '답글 작성' : '댓글 작성'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
