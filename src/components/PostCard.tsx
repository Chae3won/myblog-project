import { Link } from 'react-router-dom'
import { Heart, MessageCircle, Eye, User } from 'lucide-react'
import { getRelativeTime, getGradientForPost } from '@/lib/utils'

interface PostCardProps {
  post: {
    id: string
    title: string
    content: string
    thumbnail_url: string | null
    created_at: string
    tags: string[] | null
    views: number
    author: {
      nickname: string | null
      avatar_url: string | null
      email: string
    }
    likes_count: number
    comments_count: number
  }
}

export const PostCard = ({ post }: PostCardProps) => {
  return (
    <Link
      to={`/post/${post.id}`}
      className="group block bg-white rounded-lg overflow-hidden border hover:shadow-xl transition-all duration-300"
    >
      {/* 썸네일 */}
      <div className="relative h-48 overflow-hidden">
        {post.thumbnail_url ? (
          <img
            src={post.thumbnail_url}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${getGradientForPost(
              post.id
            )}`}
          />
        )}
      </div>

      {/* 콘텐츠 */}
      <div className="p-5">
        {/* 제목 */}
        <h3 className="text-xl font-bold mb-2 line-clamp-2 group-hover:text-primary transition-colors">
          {post.title}
        </h3>

        {/* 내용 미리보기 */}
        <p className="text-gray-600 text-sm line-clamp-3 mb-4">
          {post.content}
        </p>

        {/* 태그 */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {post.tags.slice(0, 3).map((tag, index) => (
              <span
                key={index}
                className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* 하단 정보 */}
        <div className="flex items-center justify-between pt-4 border-t">
          {/* 작성자 */}
          <div className="flex items-center gap-2">
            {post.author.avatar_url ? (
              <img
                src={post.author.avatar_url}
                alt={post.author.nickname || ''}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                <User className="w-4 h-4 text-gray-400" />
              </div>
            )}
            <div className="flex flex-col">
              <span className="text-sm font-medium">
                {post.author.nickname || post.author.email.split('@')[0]}
              </span>
              <span className="text-xs text-gray-500">
                {getRelativeTime(post.created_at)}
              </span>
            </div>
          </div>

          {/* 통계 */}
          <div className="flex items-center gap-3 text-gray-500 text-sm">
            <div className="flex items-center gap-1">
              <Heart className="w-4 h-4" />
              <span>{post.likes_count}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageCircle className="w-4 h-4" />
              <span>{post.comments_count}</span>
            </div>
            <div className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              <span>{post.views}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
