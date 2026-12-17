import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import express, { type Request, type Response } from 'express'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')

function loadEnv(filePath: string) {
  if (!fs.existsSync(filePath)) return
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/)
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '')
  }
}

loadEnv(path.join(rootDir, '.env'))

const port = Number(process.env.API_PORT || 3001)
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_DATABASE || 'egitim_portali',
  user: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
})

const app = express()
app.use(express.json({ limit: '1mb' }))
app.use((_req, res, next) => {
  res.header('Access-Control-Allow-Origin', process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  if (_req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

const tableMap = {
  users: 'users', roles: 'roles', user_roles: 'user_roles', instructors: 'instructors', students: 'students',
  categories: 'categories', courses: 'courses', course_instructors: 'course_instructors', enrollments: 'enrollments',
  lesson_contents: 'lesson_contents', lesson_progress: 'lesson_progress', assignments: 'assignments', exams: 'exams',
  exam_grades: 'exam_grades', certificates: 'certificates', attendance: 'attendance', schedules: 'schedules',
  announcements: 'announcements', course_announcements: 'course_announcements', invoices: 'invoices', payments: 'payments',
  applications: 'applications', support_requests: 'support_requests', student_evaluations: 'student_evaluations',
  gallery_images: 'gallery_images', legal_documents: 'legal_documents', social_links: 'social_links', report_snapshots: 'report_snapshots',
} as const

type TableName = keyof typeof tableMap
const tableNames = Object.keys(tableMap) as TableName[]
const tableNameSet = new Set<string>(tableNames)

function isTableName(value: string): value is TableName {
  return tableNameSet.has(value)
}

function isSafeIdentifier(value: string) {
  return /^[a-zA-Z0-9_]+$/.test(value)
}

function cleanRows(rows: unknown[]) {
  return rows.map((row) => {
    if (!row || typeof row !== 'object') return row
    const copy = { ...(row as Record<string, unknown>) }
    if ('password_hash' in copy) delete copy.password_hash
    return copy
  })
}

async function queryTable(table: TableName) {
  const [rows] = await pool.query(`SELECT * FROM \`${tableMap[table]}\``)
  return cleanRows(rows as unknown[])
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true, database: process.env.DB_DATABASE || 'egitim_portali' })
  } catch (error) {
    res.status(503).json({ ok: false, message: 'MariaDB bağlantısı kurulamadı.', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.get('/api/data/:table', async (req: Request<{ table: string }>, res: Response) => {
  const table = req.params.table as TableName
  if (!tableNames.includes(table)) return res.status(404).json({ message: 'Geçersiz tablo.' })
  try {
    res.json({ data: await queryTable(table), source: 'database' })
  } catch (error) {
    res.status(503).json({ message: 'Veri alınamadı.', source: 'database', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.get('/api/admin/tables', async (_req, res) => {
  try {
    const [columns] = await pool.query(
      `SELECT TABLE_NAME table_name, COLUMN_NAME column_name, DATA_TYPE data_type, IS_NULLABLE is_nullable,
        COLUMN_KEY column_key, EXTRA extra, ORDINAL_POSITION ordinal_position
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (?) ORDER BY TABLE_NAME, ORDINAL_POSITION`,
      [process.env.DB_DATABASE || 'egitim_portali', tableNames],
    )
    res.json({ tables: tableNames.map((table) => ({
      name: table,
      label: table.replaceAll('_', ' '),
      columns: (columns as Record<string, unknown>[]).filter((column) => column.table_name === table),
    })) })
  } catch (error) {
    res.status(503).json({ message: 'Tablo bilgileri alinamadi.', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.get('/api/admin/tables/:table', async (req, res) => {
  const table = req.params.table
  if (!isTableName(table)) return res.status(404).json({ message: 'Gecersiz tablo.' })
  try {
    const [rows] = await pool.query(`SELECT * FROM \`${tableMap[table]}\` LIMIT 500`)
    const [columns] = await pool.query(
      `SELECT COLUMN_NAME column_name, DATA_TYPE data_type, IS_NULLABLE is_nullable, COLUMN_KEY column_key, EXTRA extra
       FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION`,
      [process.env.DB_DATABASE || 'egitim_portali', table],
    )
    res.json({ table, rows: cleanRows(rows as unknown[]), columns })
  } catch (error) {
    res.status(503).json({ message: 'Tablo verisi alinamadi.', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.post('/api/admin/tables/:table', async (req, res) => {
  const table = req.params.table
  if (!isTableName(table)) return res.status(404).json({ message: 'Gecersiz tablo.' })
  const data = req.body?.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return res.status(400).json({ message: 'Gecerli bir veri nesnesi gonderin.' })
  const entries = Object.entries(data).filter(([column]) => isSafeIdentifier(column))
  if (!entries.length) return res.status(400).json({ message: 'Kaydedilecek alan bulunamadi.' })
  try {
    const [result] = await pool.query(`INSERT INTO \`${tableMap[table]}\` (${entries.map(([column]) => `\`${column}\``).join(',')}) VALUES (${entries.map(() => '?').join(',')})`, entries.map(([, value]) => value === '' ? null : value))
    res.status(201).json({ ok: true, data: result })
  } catch (error) {
    res.status(400).json({ message: 'Kayit eklenemedi.', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.put('/api/admin/tables/:table', async (req, res) => {
  const table = req.params.table
  if (!isTableName(table)) return res.status(404).json({ message: 'Gecersiz tablo.' })
  const keys = req.body?.keys
  const data = req.body?.data
  if (!keys || typeof keys !== 'object' || !data || typeof data !== 'object') return res.status(400).json({ message: 'Anahtar ve veri gonderilmelidir.' })
  const updates = Object.entries(data).filter(([column]) => isSafeIdentifier(column))
  const conditions = Object.entries(keys).filter(([column]) => isSafeIdentifier(column))
  if (!updates.length || !conditions.length) return res.status(400).json({ message: 'Guncelleme alani bulunamadi.' })
  try {
    await pool.query(`UPDATE \`${tableMap[table]}\` SET ${updates.map(([column]) => `\`${column}\` = ?`).join(', ')} WHERE ${conditions.map(([column]) => `\`${column}\` = ?`).join(' AND ')}`, [...updates.map(([, value]) => value === '' ? null : value), ...conditions.map(([, value]) => value)])
    res.json({ ok: true })
  } catch (error) {
    res.status(400).json({ message: 'Kayit guncellenemedi.', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.delete('/api/admin/tables/:table', async (req, res) => {
  const table = req.params.table
  if (!isTableName(table)) return res.status(404).json({ message: 'Gecersiz tablo.' })
  const keys = req.body?.keys
  const conditions = keys && typeof keys === 'object' ? Object.entries(keys).filter(([column]) => isSafeIdentifier(column)) : []
  if (!conditions.length) return res.status(400).json({ message: 'Silme anahtari bulunamadi.' })
  try {
    await pool.query(`DELETE FROM \`${tableMap[table]}\` WHERE ${conditions.map(([column]) => `\`${column}\` = ?`).join(' AND ')}`, conditions.map(([, value]) => value))
    res.json({ ok: true })
  } catch (error) {
    res.status(400).json({ message: 'Kayit silinemedi.', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.get('/api/admin/reports', async (_req, res) => {
  const reports = [
    { key: 'course-performance', title: 'Kurs performans özeti', description: 'Kursların kayıt, ortalama ilerleme ve tamamlanma durumunu listeler.', viewName: 'vw_course_performance', category: 'Performans', query: `SELECT c.code, c.title, c.status, COUNT(e.id) enrollment_count, ROUND(COALESCE(AVG(e.progress_percent), 0), 1) avg_progress, SUM(e.status = 'completed') completed_count FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id GROUP BY c.id, c.code, c.title, c.status ORDER BY enrollment_count DESC` },
    { key: 'student-engagement', title: 'Öğrenci katılım analizi', description: 'Öğrencilerin aktif kayıt ve öğrenme ilerlemesini karşılaştırır.', viewName: 'vw_student_engagement', category: 'Öğrenme', query: `SELECT s.student_no, CONCAT(u.first_name, ' ', u.last_name) student_name, s.status, COUNT(e.id) enrollment_count, ROUND(COALESCE(AVG(e.progress_percent), 0), 1) avg_progress, MAX(e.last_accessed_at) last_accessed_at FROM students s JOIN users u ON u.id = s.user_id LEFT JOIN enrollments e ON e.student_id = s.id GROUP BY s.id, s.student_no, u.first_name, u.last_name, s.status ORDER BY avg_progress DESC` },
    { key: 'content-catalog', title: 'İçerik ve yayın durumu', description: 'Kurs ve ders içeriklerinin yayınlanma durumunu gösterir.', viewName: 'vw_content_catalog', category: 'İçerik', query: `SELECT c.code, c.title, COUNT(l.id) lesson_count, SUM(l.is_published = 1) published_lessons, SUM(l.is_preview = 1) preview_lessons, c.status FROM courses c LEFT JOIN lesson_contents l ON l.course_id = c.id GROUP BY c.id, c.code, c.title, c.status ORDER BY lesson_count DESC` },
    { key: 'financial-summary', title: 'Finansal özet', description: 'Fatura durumlarını ve ödeme toplamlarını durum bazında özetler.', viewName: 'vw_financial_summary', category: 'Finans', query: `SELECT i.status invoice_status, COUNT(i.id) invoice_count, ROUND(SUM(i.total_amount), 2) invoice_total, ROUND(COALESCE(SUM(p.amount), 0), 2) payment_total FROM invoices i LEFT JOIN payments p ON p.invoice_id = i.id AND p.status = 'successful' GROUP BY i.status ORDER BY invoice_total DESC` },
    { key: 'support-summary', title: 'Destek talebi özeti', description: 'Destek taleplerinin durum, tür ve çözüm yoğunluğunu listeler.', viewName: 'vw_support_summary', category: 'Operasyon', query: `SELECT status, request_type, COUNT(*) request_count, MIN(created_at) first_request, MAX(created_at) latest_request FROM support_requests GROUP BY status, request_type ORDER BY request_count DESC` },
  ]
  try {
    const data = await Promise.all(reports.map(async ({ query, ...report }) => {
      const [rows] = await pool.query(query)
      const clean = cleanRows(rows as unknown[])
      return { ...report, rows: clean, rowCount: clean.length }
    }))
    res.json({ reports: data, source: 'database' })
  } catch (error) {
    res.status(503).json({ message: 'Rapor verileri alinamadi.', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.get('/api/bootstrap', async (_req, res) => {
  try {
    const entries = await Promise.all(tableNames.map(async (table) => [table, await queryTable(table)] as const))
    res.json({ source: 'database', data: Object.fromEntries(entries) })
  } catch (error) {
    res.status(503).json({ message: 'Portal verileri alınamadı.', source: 'database', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.post('/api/support-requests', async (req, res) => {
  const { user_id = null, name, email, request_type = 'contact', subject, message } = req.body ?? {}
  if (!name || !email || !subject || !message) return res.status(400).json({ message: 'Ad, e-posta, konu ve mesaj zorunludur.' })
  try {
    const [result] = await pool.execute(
      'INSERT INTO support_requests (user_id, name, email, request_type, subject, message) VALUES (?, ?, ?, ?, ?, ?)',
      [user_id, name, email, request_type, subject, message],
    )
    res.status(201).json({ ok: true, data: result })
  } catch (error) {
    res.status(503).json({ message: 'Talep kaydedilemedi.', detail: error instanceof Error ? error.message : 'Unknown error' })
  }
})

app.use((_req, res) => res.status(404).json({ message: 'API endpoint bulunamadı.' }))

const server = http.createServer(app)
server.listen(port, () => console.log(`API hazır: http://localhost:${port}/api/health`))

async function close() {
  await pool.end()
  server.close()
}
process.on('SIGINT', close)
process.on('SIGTERM', close)
