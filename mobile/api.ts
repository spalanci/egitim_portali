export type Course = {
  id: number
  title: string
  category?: string
  progress: number
  totalLessons: number
  completedLessons: number
  next?: string
  color: 'coral' | 'blue' | 'yellow'
}

export type PortalData = {
  user: { name: string; initials: string; subtitle: string }
  stats: { activeCourses: number; completedLessons: number; progress: number; learningHours: number }
  courses: Course[]
  announcements: { tag: string; title: string; date: string; color: Course['color'] }[]
  schedules: { date: string; day: string; title: string; time: string; type: string }[]
}

export const fallbackData: PortalData = {
  user: { name: 'Selin Demir', initials: 'SD', subtitle: 'Öğrenci hesabı' },
  stats: { activeCourses: 3, completedLessons: 8, progress: 68, learningHours: 24 },
  courses: [
    { id: 1, title: 'Figma ile Arayüz Tasarımı', category: 'TASARIM', progress: 72, totalLessons: 11, completedLessons: 8, next: 'Bugün · 19:00', color: 'coral' },
    { id: 2, title: 'Modern Web Geliştirme', category: 'YAZILIM', progress: 38, totalLessons: 12, completedLessons: 4, next: 'Yarın · 20:30', color: 'blue' },
    { id: 3, title: 'Kariyerine Yön Ver', category: 'KARİYER', progress: 91, totalLessons: 11, completedLessons: 10, next: '12 Ara · 18:30', color: 'yellow' },
  ],
  announcements: [
    { tag: 'YENİ EĞİTİM', title: 'Portfolyo hazırlama atölyesi başlıyor', date: 'Bugün · 10:24', color: 'coral' },
    { tag: 'ETKINLIK', title: 'Aralik ayi canli soru-cevap bulusmasi', date: '5 Ara 2026', color: 'blue' },
    { tag: 'HATIRLATMA', title: 'Figma dersinin yeni bölümü yayında', date: '3 Ara 2026', color: 'yellow' },
  ],
  schedules: [
    { date: '07', day: 'Pzt', title: 'Figma ile Arayüz Tasarımı', time: '19:00 — 20:30', type: 'Canlı ders' },
    { date: '09', day: 'Çar', title: 'Modern Web Geliştirme', time: '20:30 — 22:00', type: 'Online' },
    { date: '12', day: 'Cmt', title: 'Kariyerine Yön Ver', time: '18:30 — 20:00', type: 'Atölye' },
  ],
}

type Raw = Record<string, Record<string, unknown>[]>
const apiUrl = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/$/, '')

export function normalize(raw: Raw): PortalData {
  const users = raw.users || []
  const user = users.find((item) => item.id === 3) || users[0]
  const studentId = Number((raw.students || []).find((item) => item.user_id === user?.id)?.id || 1)
  const enrollments = (raw.enrollments || []).filter((item) => Number(item.student_id) === studentId && item.status !== 'cancelled')
  const courses = raw.courses || []
  const categories = raw.categories || []
  const mapped = enrollments.map((enrollment, index) => {
    const course = courses.find((item) => item.id === enrollment.course_id)
    const category = categories.find((item) => item.id === course?.category_id)
    const total = Number(course?.total_lessons || 0)
    const progress = Number(enrollment.progress_percent || 0)
    return { id: Number(course?.id || index), title: String(course?.title || 'Egitim'), category: String(category?.name || 'EGITIM').toLocaleUpperCase('tr-TR'), progress, totalLessons: total, completedLessons: Math.round(total * progress / 100), color: (['coral', 'blue', 'yellow'] as const)[index % 3] }
  })
  const progressValues = enrollments.map((item) => Number(item.progress_percent || 0))
  return {
    user: { name: `${user?.first_name || 'Selin'} ${user?.last_name || 'Demir'}`, initials: `${String(user?.first_name || 'S')[0]}${String(user?.last_name || 'D')[0]}`, subtitle: 'Öğrenci hesabı' },
    stats: { activeCourses: enrollments.filter((item) => item.status === 'active').length || fallbackData.stats.activeCourses, completedLessons: Math.round(progressValues.reduce((a, b) => a + b, 0) / 10) || fallbackData.stats.completedLessons, progress: Math.round(progressValues.reduce((a, b) => a + b, 0) / Math.max(progressValues.length, 1)) || fallbackData.stats.progress, learningHours: 24 },
    courses: mapped.length ? mapped : fallbackData.courses,
    announcements: fallbackData.announcements,
    schedules: fallbackData.schedules,
  }
}

export async function fetchPortalData(): Promise<{ data: PortalData; connected: boolean }> {
  const response = await fetch(`${apiUrl}/api/bootstrap`)
  if (!response.ok) throw new Error(`API ${response.status}`)
  const payload = await response.json() as { data: Raw }
  return { data: normalize(payload.data), connected: true }
}

export async function sendSupportRequest(payload: { name: string; email: string; subject: string; message: string }) {
  const response = await fetch(`${apiUrl}/api/support-requests`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  if (!response.ok) throw new Error('Talep gönderilemedi')
}
