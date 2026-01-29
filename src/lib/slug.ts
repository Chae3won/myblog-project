/**
 * 제목을 URL 친화적인 slug로 변환
 */
export function generateSlug(title: string): string {
  // 기본 정리: 소문자, 공백 제거, 특수문자 제거
  const cleanTitle = title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s가-힣-]/g, '') // 알파벳, 숫자, 한글, 공백, 하이픈만 남김
    .replace(/\s+/g, '-') // 공백을 하이픈으로
    .replace(/-+/g, '-') // 연속된 하이픈을 하나로
    .substring(0, 50) // 최대 50자

  // 타임스탬프 추가하여 고유성 보장
  const timestamp = Date.now().toString(36) // 36진수로 변환하여 짧게
  
  return `${cleanTitle}-${timestamp}`
}

/**
 * slug가 유효한지 검증
 */
export function isValidSlug(slug: string): boolean {
  // 알파벳, 숫자, 하이픈, 한글만 허용
  const slugRegex = /^[a-z0-9가-힣-]+$/
  return slugRegex.test(slug) && slug.length > 0 && slug.length <= 100
}
