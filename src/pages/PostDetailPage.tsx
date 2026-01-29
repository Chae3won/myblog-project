import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { CommentInput } from '@/components/CommentInput'
import { CommentItem } from '@/components/CommentItem'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ArrowLeft,
  Trash2,
  Lock,
  Globe,
  Calendar,
  Heart,
  Share2,
  Edit,
  User,
  MessageCircle,
} from 'lucide-react'
import { toast } from 'sonner'

interface Post {
  id: string
  title: string
  content: string
  created_at: string
  author_id: string
  tags: string[] | null
  is_public: boolean
  slug: string | null
  views: number
  profiles: {
    nickname: string | null
    avatar_url: string | null
    email: string
  }
}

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

export const PostDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [likesCount, setLikesCount] = useState(0)
  const [isLiked, setIsLiked] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  
  // 댓글 관련 state
  const [comments, setComments] = useState<Comment[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentsPage, setCommentsPage] = useState(0)
  const [hasMoreComments, setHasMoreComments] = useState(true)
  const [totalCommentsCount, setTotalCommentsCount] = useState(0)
  const COMMENTS_PER_PAGE = 20

  useEffect(() => {
    if (id) {
      fetchPost()
      fetchLikes()
      fetchComments(true)
    }
  }, [id, user])

  const fetchPost = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(
          `
          *,
          profiles!posts_author_id_fkey (
            nickname,
            avatar_url,
            email
          )
        `
        )
        .eq('id', id)
        .single()

      if (error) throw error

      // 비공개 게시글인데 작성자가 아닌 경우
      if (!data.is_public && (!user || user.id !== data.author_id)) {
        toast.error('비공개 게시글입니다.')
        navigate('/')
        return
      }

      setPost(data)

      // 조회수 증가 (작성자가 아닌 경우에만)
      if (!user || user.id !== data.author_id) {
        await supabase
          .from('posts')
          .update({ views: (data.views || 0) + 1 })
          .eq('id', id)
      }
    } catch (error) {
      console.error('게시글을 불러오는데 실패했습니다:', error)
      toast.error('게시글을 불러올 수 없습니다.')
    } finally {
      setLoading(false)
    }
  }

  const fetchLikes = async () => {
    try {
      // 좋아요 수
      const { count } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', id)

      setLikesCount(count || 0)

      // 현재 사용자가 좋아요했는지
      if (user) {
        const { data } = await supabase
          .from('likes')
          .select('id')
          .eq('post_id', id)
          .eq('user_id', user.id)
          .single()

        setIsLiked(!!data)
      }
    } catch (error) {
      console.error('좋아요 정보를 불러오는데 실패했습니다:', error)
    }
  }

  const fetchComments = async (reset = false) => {
    setCommentsLoading(true)
    const page = reset ? 0 : commentsPage

    try {
      // 전체 댓글 수 (삭제되지 않은 댓글만)
      const { count } = await supabase
        .from('comments')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', id)
        .is('parent_id', null)
        .eq('is_deleted', false)

      setTotalCommentsCount(count || 0)

      // 댓글 데이터 (최상위 댓글만, 최신순)
      const from = page * COMMENTS_PER_PAGE
      const to = from + COMMENTS_PER_PAGE - 1

      const { data: commentsData, error } = await supabase
        .from('comments')
        .select(
          `
          *,
          profiles!comments_user_id_profiles_fkey (
            nickname,
            avatar_url,
            email
          )
        `
        )
        .eq('post_id', id)
        .is('parent_id', null)
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) throw error

      // 각 댓글의 좋아요 수와 사용자 좋아요 여부 가져오기
      const commentsWithLikes = await Promise.all(
        (commentsData || []).map(async (comment) => {
          const { count: likesCount } = await supabase
            .from('comment_likes')
            .select('*', { count: 'exact', head: true })
            .eq('comment_id', comment.id)

          let isLiked = false
          if (user) {
            const { data: likeData } = await supabase
              .from('comment_likes')
              .select('id')
              .eq('comment_id', comment.id)
              .eq('user_id', user.id)
              .single()

            isLiked = !!likeData
          }

          return {
            ...comment,
            likes_count: likesCount || 0,
            is_liked: isLiked,
          }
        })
      )

      // 각 댓글의 답글 가져오기 (2단계까지)
      const commentsWithReplies = await Promise.all(
        commentsWithLikes.map(async (comment) => {
          const { data: repliesData } = await supabase
            .from('comments')
            .select(
              `
              *,
              profiles (
                nickname,
                avatar_url,
                email
              )
            `
            )
            .eq('parent_id', comment.id)
            .order('created_at', { ascending: true })

          const repliesWithLikes = await Promise.all(
            (repliesData || []).map(async (reply) => {
              const { count: replyLikesCount } = await supabase
                .from('comment_likes')
                .select('*', { count: 'exact', head: true })
                .eq('comment_id', reply.id)

              let replyIsLiked = false
              if (user) {
                const { data: replyLikeData } = await supabase
                  .from('comment_likes')
                  .select('id')
                  .eq('comment_id', reply.id)
                  .eq('user_id', user.id)
                  .single()

                replyIsLiked = !!replyLikeData
              }

              // 답글의 답글 가져오기 (2단계)
              const { data: nestedRepliesData } = await supabase
                .from('comments')
                .select(
                  `
                  *,
                  profiles!comments_user_id_profiles_fkey (
                    nickname,
                    avatar_url,
                    email
                  )
                `
                )
                .eq('parent_id', reply.id)
                .order('created_at', { ascending: true })

              const nestedRepliesWithLikes = await Promise.all(
                (nestedRepliesData || []).map(async (nestedReply) => {
                  const { count: nestedLikesCount } = await supabase
                    .from('comment_likes')
                    .select('*', { count: 'exact', head: true })
                    .eq('comment_id', nestedReply.id)

                  let nestedIsLiked = false
                  if (user) {
                    const { data: nestedLikeData } = await supabase
                      .from('comment_likes')
                      .select('id')
                      .eq('comment_id', nestedReply.id)
                      .eq('user_id', user.id)
                      .single()

                    nestedIsLiked = !!nestedLikeData
                  }

                  return {
                    ...nestedReply,
                    likes_count: nestedLikesCount || 0,
                    is_liked: nestedIsLiked,
                    replies: [], // 3단계는 없음
                  }
                })
              )

              return {
                ...reply,
                likes_count: replyLikesCount || 0,
                is_liked: replyIsLiked,
                replies: nestedRepliesWithLikes,
              }
            })
          )

          return {
            ...comment,
            replies: repliesWithLikes,
          }
        })
      )

      if (reset) {
        setComments(commentsWithReplies as any)
        setCommentsPage(1)
      } else {
        setComments((prev) => [...prev, ...(commentsWithReplies as any)])
        setCommentsPage((prev) => prev + 1)
      }

      setHasMoreComments((count || 0) > (page + 1) * COMMENTS_PER_PAGE)
    } catch (error) {
      console.error('댓글을 불러오는데 실패했습니다:', error)
    } finally {
      setCommentsLoading(false)
    }
  }

  const handleLike = async () => {
    if (!user) {
      toast.error('로그인이 필요합니다.')
      navigate('/login')
      return
    }

    try {
      if (isLiked) {
        // 좋아요 취소
        await supabase
          .from('likes')
          .delete()
          .eq('post_id', id)
          .eq('user_id', user.id)

        setIsLiked(false)
        setLikesCount((prev) => prev - 1)
        toast.success('좋아요를 취소했습니다.')
      } else {
        // 좋아요
        await supabase.from('likes').insert({
          post_id: id,
          user_id: user.id,
        })

        setIsLiked(true)
        setLikesCount((prev) => prev + 1)
        toast.success('좋아요를 눌렀습니다.')
      }
    } catch (error) {
      console.error('좋아요 처리 실패:', error)
      toast.error('좋아요 처리에 실패했습니다.')
    }
  }

  const handleShare = async () => {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      toast.success('주소가 클립보드에 복사되었습니다!')
    } catch (error) {
      console.error('주소 복사 실패:', error)
      toast.error('주소 복사에 실패했습니다.')
    }
  }

  const handleDelete = async () => {
    try {
      const { error } = await supabase.from('posts').delete().eq('id', id)

      if (error) throw error
      toast.success('게시글이 삭제되었습니다.')
      navigate('/')
    } catch (error) {
      console.error('게시글 삭제에 실패했습니다:', error)
      toast.error('게시글 삭제에 실패했습니다.')
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">로딩 중...</p>
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p className="text-gray-500 mb-4">게시글을 찾을 수 없습니다.</p>
        <Button onClick={() => navigate('/')}>홈으로 돌아가기</Button>
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          목록으로
        </Button>

        <article className="bg-white rounded-lg shadow-sm border overflow-hidden">
          {/* 헤더 */}
          <div className="p-8 md:p-12 border-b">
            <div className="flex items-center gap-2 mb-4">
              {post.is_public ? (
                <div className="flex items-center gap-1 text-sm text-green-600 bg-green-50 px-2 py-1 rounded">
                  <Globe className="h-3 w-3" />
                  <span>공개</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                  <Lock className="h-3 w-3" />
                  <span>비공개</span>
                </div>
              )}
            </div>

            <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
              {post.title}
            </h1>

            {/* 작성자 정보 */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                {post.profiles.avatar_url ? (
                  <img
                    src={post.profiles.avatar_url}
                    alt={post.profiles.nickname || ''}
                    className="w-12 h-12 rounded-full object-cover border-2 border-gray-200"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center border-2 border-gray-300">
                    <User className="w-6 h-6 text-gray-400" />
                  </div>
                )}
                <div>
                  <p className="font-semibold text-lg">
                    {post.profiles.nickname ||
                      post.profiles.email.split('@')[0]}
                  </p>
                  <div className="flex items-center gap-2 text-gray-500 text-sm">
                    <Calendar className="h-3 w-3" />
                    <time>
                      {new Date(post.created_at).toLocaleDateString('ko-KR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </time>
                  </div>
                </div>
              </div>
            </div>

            {/* 태그 */}
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {post.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="text-sm px-3 py-1 bg-primary/10 text-primary rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 본문 */}
          <div className="p-8 md:p-12">
            <div className="prose prose-lg max-w-none">
              <div className="whitespace-pre-wrap text-gray-800 leading-relaxed">
                {post.content}
              </div>
            </div>
          </div>

          {/* 하단 액션 버튼 */}
          <div className="p-6 bg-gray-50 border-t">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {/* 좋아요 버튼 */}
                <Button
                  variant={isLiked ? 'default' : 'outline'}
                  size="lg"
                  onClick={handleLike}
                  className="gap-2"
                >
                  <Heart
                    className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`}
                  />
                  <span>{likesCount}</span>
                </Button>

                {/* 공유 버튼 */}
                <Button variant="outline" size="lg" onClick={handleShare}>
                  <Share2 className="h-5 w-5 mr-2" />
                  공유
                </Button>
              </div>

              {/* 작성자 전용 버튼 */}
              {user && user.id === post.author_id && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => navigate(`/edit/${post.id}`)}
                  >
                    <Edit className="h-5 w-5 mr-2" />
                    수정
                  </Button>
                  <Button
                    variant="destructive"
                    size="lg"
                    onClick={() => setIsDeleteDialogOpen(true)}
                  >
                    <Trash2 className="h-5 w-5 mr-2" />
                    삭제
                  </Button>
                </div>
              )}
            </div>
          </div>
        </article>

        {/* 댓글 섹션 */}
        <div className="max-w-4xl mx-auto mt-8 bg-white rounded-lg shadow-sm border p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <MessageCircle className="h-6 w-6" />
              댓글
              <span className="text-gray-500 text-xl">({totalCommentsCount})</span>
            </h2>
          </div>

          {/* 댓글 입력 */}
          <div className="mb-8">
            <CommentInput
              postId={id!}
              onSuccess={() => fetchComments(true)}
            />
          </div>

          {/* 댓글 목록 */}
          {commentsLoading && comments.length === 0 ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-20" />
              <p>첫 번째 댓글을 작성해보세요!</p>
            </div>
          ) : (
            <>
              <div className="divide-y">
                {comments.map((comment: any) => (
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    replies={comment.replies || []}
                    onUpdate={() => fetchComments(true)}
                  />
                ))}
              </div>

              {/* 더보기 버튼 */}
              {hasMoreComments && (
                <div className="mt-6 text-center">
                  <Button
                    variant="outline"
                    onClick={() => fetchComments(false)}
                    disabled={commentsLoading}
                  >
                    {commentsLoading ? '로딩 중...' : '댓글 더보기'}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 삭제 확인 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>게시글 삭제</DialogTitle>
            <DialogDescription>
              정말로 이 게시글을 삭제하시겠습니까? 이 작업은 되돌릴 수
              없습니다.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              취소
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                handleDelete()
                setIsDeleteDialogOpen(false)
              }}
            >
              삭제
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
