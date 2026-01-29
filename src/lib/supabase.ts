import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL과 Anon Key가 환경 변수에 설정되지 않았습니다.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true, // 세션을 로컬 스토리지에 저장
    autoRefreshToken: true, // 토큰 자동 갱신
    detectSessionInUrl: true, // URL에서 세션 감지
    storage: window.localStorage, // 로컬 스토리지 사용
  },
})
