export type PortalCourse = {
  id: number
  title: string
  category?: string
  category_id?: number
  progress: number
  totalLessons: number
  completedLessons: number
  next?: string
  color: 'coral' | 'blue' | 'yellow'
}

export type PortalAnnouncement = { tag: string; title: string; date: string; color: 'coral' | 'blue' | 'yellow' }
export type PortalSchedule = { date: string; day: string; title: string; time: string; type: string; typeClass?: string }

export type PortalData = {
  user: { name: string; initials: string; subtitle: string }
  stats: { activeCourses: number; completedLessons: number; progress: number; learningHours: number }
  courses: PortalCourse[]
  announcements: PortalAnnouncement[]
  schedules: PortalSchedule[]
}

export const fallbackPortalData: PortalData = {
  user: { name: 'Selin Demir', initials: 'SD', subtitle: 'Öğrenci hesabı' },
  stats: { activeCourses: 3, completedLessons: 8, progress: 68, learningHours: 24 },
  courses: [
    { id: 1, title: 'Figma ile Arayüz Tasarımı', category: 'TASARIM', progress: 72, totalLessons: 11, completedLessons: 8, next: 'Bugün · 19:00', color: 'coral' },
    { id: 2, title: 'Modern Web Geliştirme', category: 'YAZILIM', progress: 38, totalLessons: 12, completedLessons: 4, next: 'Yarın · 20:30', color: 'blue' },
    { id: 3, title: 'Kariyerine Yön Ver', category: 'KARİYER', progress: 91, totalLessons: 11, completedLessons: 10, next: '12 Ara · 18:30', color: 'yellow' },
  ],
  announcements: [
    { tag: 'YENİ EĞİTİM', title: 'Portfolyo hazırlama atölyesi başlıyor', date: 'Bugün · 10:24', color: 'coral' },
    { tag: 'ETKİNLİK', title: 'Aralık ayı canlı soru-cevap buluşması', date: '5 Ara 2026', color: 'blue' },
    { tag: 'HATIRLATMA', title: 'Figma dersinin yeni bölümü yayında', date: '3 Ara 2026', color: 'yellow' },
  ],
  schedules: [
    { date: '07', day: 'Pzt', title: 'Figma ile Arayüz Tasarımı', time: '19:00 — 20:30', type: 'Canlı ders' },
    { date: '09', day: 'Çar', title: 'Modern Web Geliştirme', time: '20:30 — 22:00', type: 'Online', typeClass: 'online' },
    { date: '12', day: 'Cmt', title: 'Kariyerine Yön Ver', time: '18:30 — 20:00', type: 'Atölye', typeClass: 'workshop' },
  ],
}

type Bootstrap = Record<string, Record<string, unknown>[]>

function dateLabel(date?: string | Date) {
  if (!date) return ''
  const value = new Date(date)
  if (Number.isNaN(value.getTime())) return String(date)
  return value.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }).replace('.', '')
}

function timeLabel(start?: string, end?: string) {
  const format = (value?: string) => value ? new Date(value).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : ''
  return `${format(start)} — ${format(end)}`
}

export function normalizeBootstrap(raw: Bootstrap): PortalData {
  const users = raw.users ?? []
  const user = users.find((item) => item.id === 3) ?? users[0]
  const studentId = Number((raw.students ?? []).find((item) => item.user_id === user?.id)?.id ?? 1)
  const enrollments = (raw.enrollments ?? []).filter((item) => Number(item.student_id) === studentId && item.status !== 'cancelled')
  const courses = raw.courses ?? []
  const categories = raw.categories ?? []
  const schedules = (raw.schedules ?? []).filter((item) => enrollments.some((enrollment) => enrollment.course_id === item.course_id))
  const announcements = raw.announcements ?? []

  const mappedCourses: PortalCourse[] = enrollments.map((enrollment, index) => {
    const course = courses.find((item) => item.id === enrollment.course_id)
    const category = categories.find((item) => item.id === course?.category_id)
    const totalLessons = Number(course?.total_lessons ?? 0)
    const progress = Number(enrollment.progress_percent ?? 0)
    return {
      id: Number(course?.id ?? index), title: String(course?.title ?? 'Eğitim'), category: String(category?.name ?? 'EĞİTİM').toLocaleUpperCase('tr-TR'),
      progress, totalLessons, completedLessons: Math.round(totalLessons * progress / 100), next: '', color: (['coral', 'blue', 'yellow'] as const)[index % 3],
    }
  })

  const mappedAnnouncements: PortalAnnouncement[] = announcements.filter((item) => Boolean(item.is_published)).slice(0, 3).map((item, index) => ({
    tag: String(item.announcement_type ?? 'general').toLocaleUpperCase('tr-TR'), title: String(item.title), date: dateLabel(String(item.published_at)), color: (['coral', 'blue', 'yellow'] as const)[index % 3],
  }))
  const mappedSchedules: PortalSchedule[] = schedules.slice(0, 3).map((item) => ({
    date: new Date(String(item.starts_at)).toLocaleDateString('tr-TR', { day: '2-digit' }),
    day: new Date(String(item.starts_at)).toLocaleDateString('tr-TR', { weekday: 'short' }),
    title: String(item.title), time: timeLabel(String(item.starts_at), String(item.ends_at)), type: String(item.delivery_type ?? 'Online'),
    typeClass: item.delivery_type === 'online' ? 'online' : item.delivery_type === 'workshop' ? 'workshop' : undefined,
  }))
  const progressValues = enrollments.map((item) => Number(item.progress_percent ?? 0))
  return {
    user: { name: `${user?.first_name ?? 'Selin'} ${user?.last_name ?? 'Demir'}`, initials: `${String(user?.first_name ?? 'S')[0]}${String(user?.last_name ?? 'D')[0]}`, subtitle: 'Öğrenci hesabı' },
    stats: { activeCourses: enrollments.filter((item) => item.status === 'active').length, completedLessons: Math.round(progressValues.reduce((a, b) => a + b, 0) / 10), progress: Math.round(progressValues.reduce((a, b) => a + b, 0) / Math.max(progressValues.length, 1)), learningHours: 24 },
    courses: mappedCourses.length ? mappedCourses : fallbackPortalData.courses,
    announcements: mappedAnnouncements.length ? mappedAnnouncements : fallbackPortalData.announcements,
    schedules: mappedSchedules.length ? mappedSchedules : fallbackPortalData.schedules,
  }
}

export async function fetchPortalData(signal?: AbortSignal): Promise<{ data: PortalData; source: 'api' | 'fallback' }> {
  const response = await fetch('/api/bootstrap', { signal })
  if (!response.ok) throw new Error(`API ${response.status}`)
  const payload = await response.json() as { data: Bootstrap }
  return { data: normalizeBootstrap(payload.data), source: 'api' }
}
