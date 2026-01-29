import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export const SignUpPage = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [bio, setBio] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // 유효성 검사
    if (!email || !password || !confirmPassword) {
      toast.error('모든 필수 항목을 입력해주세요.')
      return
    }

    if (password !== confirmPassword) {
      toast.error('비밀번호가 일치하지 않습니다.')
      return
    }

    if (password.length < 8) {
      toast.error('비밀번호는 최소 8자 이상이어야 합니다.')
      return
    }

    if (bio.length > 200) {
      toast.error('자기소개는 200자 이내로 작성해주세요.')
      return
    }

    setLoading(true)

    try {
      // 이메일 중복 확인
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('email')
        .eq('email', email)
        .single()

      if (existingProfile) {
        toast.error('이미 가입된 이메일입니다.')
        setLoading(false)
        return
      }

      // 회원가입
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      })

      if (signUpError) throw signUpError

      // 닉네임과 자기소개 업데이트
      if (authData.user) {
        const updateData: any = {}
        if (nickname) updateData.nickname = nickname
        if (bio) updateData.bio = bio

        if (Object.keys(updateData).length > 0) {
          const { error: profileError } = await supabase
            .from('profiles')
            .update(updateData)
            .eq('id', authData.user.id)

          if (profileError) {
            console.error('프로필 업데이트 오류:', profileError)
          }
        }
      }

      toast.success('회원가입이 완료되었습니다!')
      setTimeout(() => {
        navigate('/login')
      }, 1000)
    } catch (error: any) {
      console.error('회원가입 오류:', error)
      toast.error(error.message || '회원가입에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 bg-gray-50">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-lg p-8 border">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">회원가입</h1>
            <p className="text-gray-600">
              myblog에 오신 것을 환영합니다
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">
                이메일 주소 <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                disabled={loading}
                required
              />
            </div>

            <div>
              <label htmlFor="nickname" className="block text-sm font-medium mb-2">
                닉네임 <span className="text-gray-400 text-xs">(선택)</span>
              </label>
              <input
                id="nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="닉네임을 입력하세요"
                maxLength={20}
                className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                disabled={loading}
              />
              <p className="text-xs text-gray-500 mt-1">
                미입력 시 이메일 아이디가 사용됩니다
              </p>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium mb-2"
              >
                비밀번호 <span className="text-red-500">*</span>
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상 입력하세요"
                className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                disabled={loading}
                required
                minLength={8}
              />
              <p className="text-xs text-gray-500 mt-1">
                최소 8자 이상 입력해주세요
              </p>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium mb-2"
              >
                비밀번호 확인 <span className="text-red-500">*</span>
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="비밀번호를 다시 입력하세요"
                className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                disabled={loading}
                required
              />
            </div>

            <div>
              <label htmlFor="bio" className="block text-sm font-medium mb-2">
                자기소개 <span className="text-gray-400 text-xs">(선택)</span>
              </label>
              <textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="간단한 자기소개를 작성해주세요 (200자 이내)"
                rows={4}
                maxLength={200}
                className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none transition-all"
                disabled={loading}
              />
              <p className="text-xs text-gray-500 mt-1 text-right">
                {bio.length}/200
              </p>
            </div>

            <Button type="submit" className="w-full py-2.5" disabled={loading}>
              {loading ? '가입 중...' : '회원가입'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              이미 계정이 있으신가요?{' '}
              <Link
                to="/login"
                className="text-primary font-medium hover:underline"
              >
                로그인
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
