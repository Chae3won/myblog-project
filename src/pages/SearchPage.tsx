import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Search, User } from 'lucide-react'

interface PostResult {
  id: string
  title: string
  content: string
  created_at: string
  author_id: string
  thumbnail_url: string | null
  profiles: {
    nickname: string | null
    avatar_url: string | null
    email: string
  }
}

interface AuthorResult {
  id: string
  nickname: string | null
  email: string
  avatar_url: string | null
  bio: string | null
  post_count?: number
}

export const SearchPage = () => {
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const [postResults, setPostResults] = useState<PostResult[]>([])
  const [authorResults, setAuthorResults] = useState<AuthorResult[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (query) {
      searchContent()
    } else {
      setPostResults([])
      setAuthorResults([])
      setLoading(false)
    }
  }, [query])

  const searchContent = async () => {
    setLoading(true)

    try {
      // 글 검색 (제목 또는 내용에 검색어 포함, 공개 글만)
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select(`
          *,
          profiles (
            nickname,
            avatar_url,
            email
          )
        `)
        .eq('is_public', true)
        .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
        .order('created_at', { ascending: false })
        .limit(20)

      if (postsError) throw postsError

      // 작성자 검색 (닉네임에 검색어 포함)
      const { data: authorsData, error: authorsError } = await supabase
        .from('profiles')
        .select('*')
        .ilike('nickname', `%${query}%`)
        .limit(10)

      if (authorsError) throw authorsError

      // 각 작성자의 글 수 가져오기
      if (authorsData && authorsData.length > 0) {
        const authorsWithCount = await Promise.all(
          authorsData.map(async (author) => {
            const { count } = await supabase
              .from('posts')
              .select('*', { count: 'exact', head: true })
              .eq('author_id', author.id)
              .eq('is_public', true)

            return {
              ...author,
              post_count: count || 0,
            }
          })
        )
        setAuthorResults(authorsWithCount)
      } else {
        setAuthorResults([])
      }

      setPostResults(postsData || [])
    } catch (error) {
      console.error('검색 실패:', error)
    } finally {
      setLoading(false)
    }
  }

  // 검색어 하이라이트
  const highlightText = (text: string, highlight: string) => {
    if (!highlight.trim()) {
      return text
    }

    const regex = new RegExp(`(${highlight})`, 'gi')
    const parts = text.split(regex)

    return (
      <>
        {parts.map((part, index) =>
          regex.test(part) ? (
            <mark key={index} className="bg-yellow-200 px-0.5">
              {part}
            </mark>
          ) : (
            <span key={index}>{part}</span>
          )
        )}
      </>
    )
  }

  if (!query) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <div className="text-center">
          <Search className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-700 mb-2">검색어를 입력하세요</h2>
          <p className="text-gray-500">제목, 내용, 작성자를 검색할 수 있습니다.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">검색 중...</p>
        </div>
      </div>
    )
  }

  const totalResults = postResults.length + authorResults.length

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* 검색 헤더 */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">
          '<span className="text-primary">{query}</span>' 검색 결과
        </h1>
        <p className="text-gray-600">
          총 {totalResults}개의 결과를 찾았습니다.
        </p>
      </div>

      {totalResults === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Search className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 mb-2">검색 결과가 없습니다.</p>
          <p className="text-sm text-gray-500">다른 검색어로 시도해보세요.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* 작성자 검색 결과 */}
          {authorResults.length > 0 && (
            <div>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <User className="h-5 w-5" />
                작성자 ({authorResults.length})
              </h2>
              <div className="space-y-3">
                {authorResults.map((author) => (
                  <div
                    key={author.id}
                    className="block p-4 bg-white border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      {author.avatar_url ? (
                        <img
                          src={author.avatar_url}
                          alt={author.nickname || '프로필'}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                          <User className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">
                          {highlightText(author.nickname || author.email, query)}
                        </h3>
                        {author.bio && (
                          <p className="text-sm text-gray-600 line-clamp-1">{author.bio}</p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          작성한 글 {author.post_count}개
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 글 검색 결과 */}
          {postResults.length > 0 && (
            <div>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Search className="h-5 w-5" />
                게시글 ({postResults.length})
              </h2>
              <div className="space-y-4">
                {postResults.map((post) => (
                  <Link
                    key={post.id}
                    to={`/post/${post.id}`}
                    className="block p-6 bg-white border rounded-lg hover:shadow-md transition-shadow"
                  >
                    <div className="flex gap-4">
                      {/* 썸네일 */}
                      {post.thumbnail_url && (
                        <img
                          src={post.thumbnail_url}
                          alt={post.title}
                          className="w-32 h-32 object-cover rounded-lg flex-shrink-0"
                        />
                      )}

                      {/* 내용 */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xl font-semibold mb-2 line-clamp-2">
                          {highlightText(post.title, query)}
                        </h3>
                        <p className="text-gray-600 line-clamp-2 mb-3">
                          {highlightText(post.content, query)}
                        </p>

                        {/* 작성자 정보 */}
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          {post.profiles.avatar_url ? (
                            <img
                              src={post.profiles.avatar_url}
                              alt={post.profiles.nickname || '프로필'}
                              className="w-6 h-6 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center">
                              <User className="w-3 h-3 text-gray-400" />
                            </div>
                          )}
                          <span>{post.profiles.nickname || post.profiles.email}</span>
                          <span>•</span>
                          <span>{new Date(post.created_at).toLocaleDateString('ko-KR')}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
