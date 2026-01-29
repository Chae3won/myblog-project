import { useEffect, useState, useCallback } from 'react'
import { useInView } from 'react-intersection-observer'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { PostCard } from '@/components/PostCard'
import { PostCardSkeleton } from '@/components/PostCardSkeleton'
import { Button } from '@/components/ui/button'
import { TrendingUp, Clock } from 'lucide-react'

interface Post {
  id: string
  title: string
  content: string
  thumbnail_url: string | null
  created_at: string
  tags: string[] | null
  views: number
  author_id: string
  profiles: {
    nickname: string | null
    avatar_url: string | null
    email: string
  }
}

interface PostWithStats extends Post {
  likes_count: number
  comments_count: number
  author: {
    nickname: string | null
    avatar_url: string | null
    email: string
  }
}

type SortType = 'latest' | 'popular'

const POSTS_PER_PAGE = 12

export const MainPage = () => {
  const { user } = useAuth()
  const [posts, setPosts] = useState<PostWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [sortType, setSortType] = useState<SortType>('latest')
  const [page, setPage] = useState(0)

  const { ref, inView } = useInView({
    threshold: 0,
  })

  const fetchPosts = useCallback(
    async (currentPage: number, reset = false) => {
      try {
        if (reset) {
          setLoading(true)
        } else {
          setLoadingMore(true)
        }

        const from = currentPage * POSTS_PER_PAGE
        const to = from + POSTS_PER_PAGE - 1

        let query = supabase
          .from('posts')
          .select(
            `
            *,
            profiles!posts_author_id_fkey (
              nickname,
              avatar_url,
              email
            )
          `,
            { count: 'exact' }
          )
          .eq('is_public', true)
          .range(from, to)

        // 정렬
        if (sortType === 'latest') {
          query = query.order('created_at', { ascending: false })
        } else {
          // 인기순은 좋아요 + 댓글로 계산 (간단한 방식)
          query = query.order('views', { ascending: false })
        }

        const { data: postsData, error, count } = await query

        if (error) throw error

        // 각 게시글의 좋아요와 댓글 수 가져오기
        const postsWithStats = await Promise.all(
          (postsData || []).map(async (post) => {
            // 좋아요 수
            const { count: likesCount } = await supabase
              .from('likes')
              .select('*', { count: 'exact', head: true })
              .eq('post_id', post.id)

            // 댓글 수
            const { count: commentsCount } = await supabase
              .from('comments')
              .select('*', { count: 'exact', head: true })
              .eq('post_id', post.id)

            return {
              ...post,
              likes_count: likesCount || 0,
              comments_count: commentsCount || 0,
              author: post.profiles,
            }
          })
        )

        if (reset) {
          setPosts(postsWithStats)
        } else {
          setPosts((prev) => [...prev, ...postsWithStats])
        }

        setHasMore(count ? from + postsWithStats.length < count : false)
      } catch (error) {
        console.error('게시글을 불러오는데 실패했습니다:', error)
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [sortType]
  )

  // 초기 로드 및 정렬 변경 시
  useEffect(() => {
    setPage(0)
    fetchPosts(0, true)
  }, [sortType])

  // 무한 스크롤
  useEffect(() => {
    if (inView && hasMore && !loadingMore && !loading) {
      const nextPage = page + 1
      setPage(nextPage)
      fetchPosts(nextPage)
    }
  }, [inView, hasMore, loadingMore, loading, page])

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">최근 게시글</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <PostCardSkeleton key={i} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* 헤더 */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-4">최근 게시글</h1>

          {/* 정렬 버튼 */}
          <div className="flex gap-2">
            <Button
              variant={sortType === 'latest' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortType('latest')}
            >
              <Clock className="mr-2 h-4 w-4" />
              최신순
            </Button>
            <Button
              variant={sortType === 'popular' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortType('popular')}
            >
              <TrendingUp className="mr-2 h-4 w-4" />
              인기순
            </Button>
          </div>
        </div>

        {/* 게시글 그리드 */}
        {posts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-lg">
            <p className="text-gray-500 text-lg mb-4">
              아직 게시글이 없습니다.
            </p>
            {user && (
              <Button onClick={() => (window.location.href = '/write')}>
                첫 게시글 작성하기
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>

            {/* 무한 스크롤 트리거 */}
            {hasMore && (
              <div ref={ref} className="mt-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {loadingMore &&
                    [...Array(3)].map((_, i) => <PostCardSkeleton key={i} />)}
                </div>
              </div>
            )}

            {!hasMore && posts.length > 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">모든 게시글을 불러왔습니다.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
