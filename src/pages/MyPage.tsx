import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { ProfileEditModal } from '@/components/ProfileEditModal'
import { User, Pencil, Lock, Globe, Heart, FileText, Calendar } from 'lucide-react'

interface Post {
  id: string
  title: string
  content: string
  created_at: string
  tags: string[] | null
  is_public: boolean
}

export const MyPage = () => {
  const { user, profile } = useAuth()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [totalLikes, setTotalLikes] = useState(0)

  useEffect(() => {
    if (user) {
      fetchPosts()
      fetchTotalLikes()
    }
  }, [user])

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('author_id', user?.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setPosts(data || [])
    } catch (error) {
      console.error('게시글을 불러오는데 실패했습니다:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchTotalLikes = async () => {
    try {
      // 내 모든 게시글 ID 가져오기
      const { data: postsData } = await supabase
        .from('posts')
        .select('id')
        .eq('author_id', user?.id)

      if (!postsData || postsData.length === 0) {
        setTotalLikes(0)
        return
      }

      const postIds = postsData.map((p) => p.id)

      // 모든 게시글의 좋아요 수 합계
      const { count } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .in('post_id', postIds)

      setTotalLikes(count || 0)
    } catch (error) {
      console.error('좋아요 수를 불러오는데 실패했습니다:', error)
    }
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p className="text-center">로그인이 필요합니다.</p>
      </div>
    )
  }

  return (
    <>
      <ProfileEditModal open={showEditModal} onOpenChange={setShowEditModal} />
      
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* 프로필 섹션 */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8 border">
          <div className="flex items-start gap-8">
            {/* 프로필 이미지 */}
            <div className="flex-shrink-0">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.nickname || '프로필'}
                  className="w-32 h-32 rounded-full object-cover border-4 border-gray-200"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center border-4 border-gray-300">
                  <User className="w-16 h-16 text-gray-400" />
                </div>
              )}
            </div>

            {/* 프로필 정보 */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h1 className="text-3xl font-bold mb-2">
                    {profile?.nickname || user.email?.split('@')[0] || '사용자'}
                  </h1>
                  <p className="text-gray-600 mb-3">{user.email}</p>
                  
                  {/* 가입일 */}
                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                    <Calendar className="h-4 w-4" />
                    <span>
                      가입일: {new Date(user.created_at || '').toLocaleDateString('ko-KR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  {/* 통계 정보 */}
                  <div className="flex gap-6">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-blue-50 rounded-lg">
                        <FileText className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">작성한 글</p>
                        <p className="text-lg font-bold">{posts.length}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-red-50 rounded-lg">
                        <Heart className="h-5 w-5 text-red-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">받은 좋아요</p>
                        <p className="text-lg font-bold">{totalLikes}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  onClick={() => setShowEditModal(true)}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  프로필 편집
                </Button>
              </div>

              {/* 자기소개 */}
              <div className="mt-4">
                <h2 className="text-sm font-semibold text-gray-700 mb-2">
                  자기소개
                </h2>
                <p className="text-gray-700 whitespace-pre-wrap">
                  {profile?.bio || '자기소개가 없습니다.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 게시글 섹션 */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold">내가 작성한 글</h2>
            <span className="text-gray-500">{posts.length}개</span>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-gray-600">로딩 중...</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-500 mb-4">작성한 게시글이 없습니다.</p>
              <Link to="/write">
                <Button>첫 글 작성하기</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <Link
                  key={post.id}
                  to={`/post/${post.id}`}
                  className="block p-6 bg-white border rounded-lg hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-xl font-semibold flex-1">{post.title}</h3>
                    <div className="flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded ml-2">
                      {post.is_public ? (
                        <>
                          <Globe className="h-3 w-3" />
                          <span>공개</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          <span>비공개</span>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-gray-600 line-clamp-2 mb-2">{post.content}</p>
                  
                  {/* 태그 표시 */}
                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {post.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  <p className="text-sm text-gray-400">
                    {new Date(post.created_at).toLocaleDateString('ko-KR')}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
