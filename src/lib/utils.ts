import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { formatDistanceToNow } from 'date-fns'
import { ko } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 제목을 URL-friendly slug로 변환
export function generateSlug(title: string): string {
  // 한글과 특수문자 제거, 영문/숫자만 남기고 소문자로 변환
  const cleaned = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // 특수문자 제거
    .replace(/[\s_-]+/g, '-') // 공백을 하이픈으로
    .replace(/^-+|-+$/g, '') // 앞뒤 하이픈 제거

  // 한글이 포함된 경우 또는 빈 문자열인 경우 랜덤 ID 사용
  if (!cleaned || /[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/.test(title)) {
    return `post-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
  }

  return cleaned.substring(0, 100) // 최대 100자
}

// 태그 파싱 (쉼표로 구분)
export function parseTags(tagString: string): string[] {
  return tagString
    .split(',')
    .map(tag => tag.trim())
    .filter(tag => tag.length > 0)
    .slice(0, 5) // 최대 5개
}

// 상대 시간 표시 (예: 3일 전)
export function getRelativeTime(date: string): string {
  return formatDistanceToNow(new Date(date), {
    addSuffix: true,
    locale: ko,
  })
}

// 그라데이션 배경 생성
const gradients = [
  'from-blue-400 to-purple-500',
  'from-green-400 to-cyan-500',
  'from-pink-400 to-rose-500',
  'from-yellow-400 to-orange-500',
  'from-indigo-400 to-blue-500',
  'from-purple-400 to-pink-500',
]

export function getGradientForPost(postId: string): string {
  const index = parseInt(postId.slice(-6), 16) % gradients.length
  return gradients[index]
}
