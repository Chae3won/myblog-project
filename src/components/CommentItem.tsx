import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from './ui/button'
import { CommentInput } from './CommentInput'
import { toast } from 'sonner'
import { formatDistanceToNow } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Heart, MessageCircle, MoreVertical } from 'lucide-react'

interface Comment {
  id: string
  content: string
  created_at: string
  updated_at: string
  user_id: string
  post_id: string
  parent_id: string | null
  is_deleted?: boolean
  deleted_at?: string | null
  profiles: {
    nickname: string | null
    avatar_url: string | null
    email: string
  }
  likes_count?: number
  is_liked?: boolean
}

interface CommentItemProps {
  comment: Comment
  onUpdate: () => void
  replies?: Comment[]
  depth?: number
}

export const CommentItem = ({ comment, onUpdate, replies = [], depth = 0 }: CommentItemProps) => {
  const { user } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isReplying, setIsReplying] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [editContent, setEditContent] = useState(comment.content)
  const [submitting, setSubmitting] = useState(false)
  const [likesCount, setLikesCount] = useState(comment.likes_count || 0)
  const [isLiked, setIsLiked] = useState(comment.is_liked || false)

  const isAuthor = user?.id === comment.user_id
  const authorNickname = comment.profiles.nickname || comment.profiles.email
  
  // 최대 2단계까지만 들여쓰기
  const effectiveDepth = Math.min(depth, 1)
  
  // 답글의 답글은 같은 parent를 사용 (최대 2단계 구조)
  const replyParentId = depth >= 1 ? comment.parent_id : comment.id

  const handleLike = async () => {
    if (!user) {
      toast.error('로그인이 필요합니다.')
      return
    }

    try {
      if (isLiked) {
        // 좋아요 취소
        const { error } = await supabase
          .from('comment_likes')
          .delete()
          .eq('comment_id', comment.id)
          .eq('user_id', user.id)

        if (error) throw error

        setLikesCount((prev) => prev - 1)
        setIsLiked(false)
      } else {
        // 좋아요 추가
        const { error } = await supabase.from('comment_likes').insert([
          {
            comment_id: comment.id,
            user_id: user.id,
          },
        ])

        if (error) throw error

        setLikesCount((prev) => prev + 1)
        setIsLiked(true)
      }
    } catch (error: any) {
      console.error('좋아요 오류:', error)
      toast.error('좋아요 처리에 실패했습니다.')
    }
  }

  const handleEdit = async () => {
    if (!editContent.trim()) {
      toast.error('댓글 내용을 입력해주세요.')
      return
    }

    if (editContent.length > 1000) {
      toast.error('댓글은 최대 1000자까지 입력 가능합니다.')
      return
    }

    setSubmitting(true)

    try {
      const { error } = await supabase
        .from('comments')
        .update({ content: editContent.trim() })
        .eq('id', comment.id)
        .eq('user_id', user?.id)

      if (error) throw error

      toast.success('댓글이 수정되었습니다!')
      setIsEditing(false)
      onUpdate()
    } catch (error: any) {
      console.error('댓글 수정 오류:', error)
      toast.error('댓글 수정에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('정말 삭제하시겠습니까?')) return

    try {
      // 소프트 삭제: is_deleted를 true로 설정
      const { error } = await supabase
        .from('comments')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
        })
        .eq('id', comment.id)
        .eq('user_id', user?.id)

      if (error) throw error

      toast.success('댓글이 삭제되었습니다!')
      onUpdate()
    } catch (error: any) {
      console.error('댓글 삭제 오류:', error)
      toast.error('댓글 삭제에 실패했습니다.')
    }
  }

  const relativeTime = formatDistanceToNow(new Date(comment.created_at), {
    addSuffix: true,
    locale: ko,
  })

  // 삭제된 댓글 렌더링
  if (comment.is_deleted) {
    return (
      <div className="py-4">
        <div className="flex gap-3">
          {/* 삭제된 댓글 아이콘 */}
          <div className="flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
              <MessageCircle className="h-5 w-5 text-gray-400" />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-400 italic py-2">삭제된 댓글입니다</p>

            {/* 답글 목록 (삭제되어도 답글은 표시) */}
            {replies.length > 0 && (
              <div className="mt-4 space-y-4 pl-4 border-l-2 border-gray-100">
                {replies.map((reply) => (
                  <CommentItem 
                    key={reply.id} 
                    comment={reply} 
                    onUpdate={onUpdate}
                    depth={depth + 1}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="py-4">
      <div className="flex gap-3">
        {/* 프로필 이미지 */}
        <div className="flex-shrink-0">
          <img
            src={
              comment.profiles.avatar_url ||
              `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.profiles.email}`
            }
            alt={comment.profiles.nickname || '사용자'}
            className="w-10 h-10 rounded-full"
          />
        </div>

        <div className="flex-1 min-w-0">
          {/* 헤더 */}
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">
                {comment.profiles.nickname || comment.profiles.email}
              </span>
              <span className="text-xs text-gray-500">{relativeTime}</span>
              {comment.updated_at !== comment.created_at && (
                <span className="text-xs text-gray-400">(수정됨)</span>
              )}
            </div>

            {/* 메뉴 (본인만) */}
            {isAuthor && !isEditing && (
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowMenu(!showMenu)}
                  className="h-8 w-8 p-0"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>

                {showMenu && (
                  <div className="absolute right-0 mt-1 bg-white border rounded-lg shadow-lg py-1 z-10 min-w-[100px]">
                    <button
                      onClick={() => {
                        setIsEditing(true)
                        setShowMenu(false)
                      }}
                      className="w-full px-4 py-2 text-sm text-left hover:bg-gray-50"
                    >
                      수정
                    </button>
                    <button
                      onClick={() => {
                        handleDelete()
                        setShowMenu(false)
                      }}
                      className="w-full px-4 py-2 text-sm text-left hover:bg-gray-50 text-red-600"
                    >
                      삭제
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 내용 */}
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full p-2 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                rows={3}
                maxLength={1000}
                disabled={submitting}
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={handleEdit} disabled={submitting}>
                  {submitting ? '저장 중...' : '저장'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setIsEditing(false)
                    setEditContent(comment.content)
                  }}
                  disabled={submitting}
                >
                  취소
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
              {comment.content}
            </p>
          )}

          {/* 액션 버튼 */}
          {!isEditing && (
            <div className="flex items-center gap-4 mt-2">
              <button
                onClick={handleLike}
                className={`flex items-center gap-1 text-sm ${
                  isLiked ? 'text-red-500' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                <span>{likesCount > 0 ? likesCount : ''}</span>
              </button>

              <button
                onClick={() => setIsReplying(!isReplying)}
                className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
              >
                <MessageCircle className="h-4 w-4" />
                <span>답글</span>
              </button>
            </div>
          )}

          {/* 답글 입력 */}
          {isReplying && (
            <div className="mt-3">
              <CommentInput
                postId={comment.post_id}
                parentId={replyParentId}
                mentionTo={authorNickname}
                placeholder="답글을 입력하세요..."
                autoFocus
                onSuccess={() => {
                  setIsReplying(false)
                  onUpdate()
                }}
                onCancel={() => setIsReplying(false)}
              />
            </div>
          )}

          {/* 답글 목록 */}
          {replies.length > 0 && (
            <div className={`mt-4 space-y-4 ${effectiveDepth === 0 ? 'pl-4 border-l-2 border-gray-100' : ''}`}>
              {replies.map((reply) => (
                <CommentItem 
                  key={reply.id} 
                  comment={reply} 
                  onUpdate={onUpdate}
                  depth={depth + 1}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
