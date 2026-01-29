import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { SearchBar } from '@/components/SearchBar'
import { LogOut, PenSquare, User } from 'lucide-react'

export const Navbar = () => {
  const { user, profile, signOut } = useAuth()

  return (
    <nav className="border-b bg-white sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* 로고 */}
          <Link to="/" className="text-2xl font-bold hover:text-primary transition-colors flex-shrink-0">
            myblog
          </Link>

          {/* 검색창 */}
          <div className="flex-1 max-w-2xl mx-4">
            <SearchBar />
          </div>

          {/* 버튼들 */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {user ? (
              <>
                <Link to="/write">
                  <Button variant="ghost" size="sm">
                    <PenSquare className="mr-2 h-4 w-4" />
                    글쓰기
                  </Button>
                </Link>
                
                <Link to="/mypage">
                  <Button variant="ghost" size="sm" className="gap-2">
                    {profile?.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt={profile.nickname || '프로필'}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                    <span className="font-medium">
                      {profile?.nickname || user.email?.split('@')[0] || '사용자'}
                    </span>
                  </Button>
                </Link>
                
                <Button variant="ghost" size="sm" onClick={signOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  로그아웃
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    로그인
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm">회원가입</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
