import { useEffect, useMemo, useState } from 'react'
import ReportExplorer from './ReportExplorer'

type Column = { column_name: string; data_type: string; is_nullable: string; column_key: string; extra: string }
type TableInfo = { name: string; label: string; columns: Column[] }
type Row = Record<string, unknown>
type AdminTab = 'overview' | 'content' | 'reports'

const labelize = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (letter: string) => letter.toUpperCase())
const formatValue = (value: unknown) => value === null || value === undefined ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value)

export default function AdminPortal({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<AdminTab>('overview')
  const [tables, setTables] = useState<TableInfo[]>([])
  const [selected, setSelected] = useState('courses')
  const [rows, setRows] = useState<Row[]>([])
  const [columns, setColumns] = useState<Column[]>([])
  const [editing, setEditing] = useState<Row | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<Row>({})
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  const selectedInfo = tables.find((table) => table.name === selected)
  const primaryKeys = columns.filter((column) => column.column_key === 'PRI').map((column) => column.column_name)
  const visibleColumns = columns.slice(0, 6)
  const stats = useMemo(() => ({ tables: tables.length, records: rows.length, courses: selected === 'courses' ? rows.length : 0 }), [rows.length, selected, tables.length])

  async function loadTables() {
    setLoading(true)
    try {
      const response = await fetch('/api/admin/tables')
      const payload = await response.json() as { tables: TableInfo[] }
      setTables(payload.tables)
    } catch { setMessage('Admin API bağlantısı kurulamadı.') } finally { setLoading(false) }
  }

  async function loadTable(table = selected) {
    setLoading(true)
    try {
      const response = await fetch(`/api/admin/tables/${table}`)
      const payload = await response.json() as { rows: Row[]; columns: Column[] }
      setRows(payload.rows ?? []); setColumns(payload.columns ?? [])
    } catch { setMessage('Tablo verisi alınamadı.') } finally { setLoading(false) }
  }

  useEffect(() => { loadTables() }, [])
  useEffect(() => { if (tab === 'content') loadTable() }, [selected, tab])

  function openForm(row: Row | null) {
    setEditing(row); setForm(row ? { ...row } : {}); setFormOpen(true)
    setMessage('')
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const body = { data: Object.fromEntries(Object.entries(form).filter(([key]) => !editing || !primaryKeys.includes(key))) }
    const response = await fetch(`/api/admin/tables/${selected}`, { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing ? { keys: Object.fromEntries(primaryKeys.map((key) => [key, editing[key]])), ...body } : body) })
    const payload = await response.json()
    if (!response.ok) { setMessage(payload.message ?? 'İşlem başarısız.'); return }
    setMessage(editing ? 'Kayıt güncellendi.' : 'Kayıt eklendi.'); setEditing(null); setFormOpen(false); setForm({}); await loadTable()
  }

  async function remove(row: Row) {
    if (!window.confirm('Bu kayıt silinsin mi?')) return
    const response = await fetch(`/api/admin/tables/${selected}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: Object.fromEntries(primaryKeys.map((key) => [key, row[key]])) }) })
    if (response.ok) { setMessage('Kayıt silindi.'); await loadTable() } else setMessage('Kayıt silinemedi.')
  }

  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <button className="admin-brand" onClick={onBack}><span className="brand-mark">a</span><span>atölye<strong>34</strong></span></button>
      <p className="admin-side-label">YÖNETİM MERKEZİ</p>
      <button className={tab === 'overview' ? 'admin-nav active' : 'admin-nav'} onClick={() => setTab('overview')}>⌂ <span>Genel bakış</span></button>
      <button className={tab === 'content' ? 'admin-nav active' : 'admin-nav'} onClick={() => setTab('content')}>▦ <span>İçerik ve veritabanı</span></button>
      <button className={tab === 'reports' ? 'admin-nav active' : 'admin-nav'} onClick={() => setTab('reports')}>◒ <span>Analiz ve Rapor</span></button>
      <div className="admin-sidebar-bottom"><span className="admin-avatar">SA</span><div><strong>Site Admin</strong><small>Yönetici hesabı</small></div></div>
    </aside>
    <main className="admin-main">
      <header className="admin-header"><div><span className="admin-kicker">ATÖLYE 34 <i>/</i> ADMIN</span><h1>{tab === 'overview' ? 'Yönetim merkezi' : tab === 'content' ? 'İçerik ve veritabanı' : 'Analiz ve Rapor'}</h1></div><button className="admin-back" onClick={onBack}>← Portala dön</button></header>
      {message && <div className="admin-message">{message}<button onClick={() => setMessage('')}>×</button></div>}
      {tab === 'overview' && <section className="admin-content"><div className="admin-hero"><div><p className="admin-kicker">BUGÜNÜN ÖZETİ</p><h2>Portalını tek yerden yönet.</h2><p>İçerik, kullanıcılar, eğitimler ve operasyonel kayıtlar API üzerinden güncelleniyor.</p></div><span className="admin-hero-mark">34</span></div><div className="admin-stat-grid"><div><span>YÖNETİLEN TABLO</span><strong>{stats.tables || '—'}</strong><small>veritabanı tablosu</small></div><div><span>SEÇİLİ KAYIT</span><strong>{stats.records}</strong><small>{selectedInfo?.label || 'courses'}</small></div><div><span>API DURUMU</span><strong className="status-ok">●</strong><small>Bağlantı aktif</small></div></div><div className="admin-quick-grid"><button onClick={() => setTab('content')}><b>İçerik yönetimi</b><span>Tüm tablo kayıtlarını görüntüle ve düzenle →</span></button><button onClick={() => setTab('reports')}><b>Analiz ve Rapor</b><span>Kurs, kullanıcı ve talep özetlerini incele →</span></button></div></section>}
      {tab === 'reports' && <Reports tables={tables} />}
      {tab === 'content' && <section className="admin-content"><div className="admin-toolbar"><div><p className="admin-kicker">API VERİ YÖNETİMİ</p><h2>{selectedInfo?.label || selected}</h2></div><button className="admin-primary" onClick={() => openForm(null)}>+ Yeni kayıt</button></div><div className="admin-workspace"><nav className="table-list"><p>İÇERİK TABLOLARI</p>{tables.map((table) => <button className={table.name === selected ? 'selected' : ''} key={table.name} onClick={() => setSelected(table.name)}>{labelize(table.name)}<span>{table.columns.length}</span></button>)}</nav><div className="data-panel">{loading ? <div className="admin-empty">Veriler yükleniyor…</div> : rows.length === 0 ? <div className="admin-empty">Bu tabloda henüz kayıt yok. Yeni kayıt ekleyebilirsiniz.</div> : <div className="data-table-wrap"><table><thead><tr>{visibleColumns.map((column) => <th key={column.column_name}>{labelize(column.column_name)}</th>)}<th>İşlemler</th></tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{visibleColumns.map((column) => <td key={column.column_name}>{formatValue(row[column.column_name]).slice(0, 80)}</td>)}<td><button className="row-action" onClick={() => openForm(row)}>Düzenle</button><button className="row-delete" onClick={() => remove(row)}>Sil</button></td></tr>)}</tbody></table></div>}</div></div></section>}
    </main>
    {formOpen ? <div className="admin-modal-backdrop"><form className="admin-form" onSubmit={save}><button type="button" className="admin-close" onClick={() => { setEditing(null); setForm({}); setFormOpen(false) }}>×</button><p className="admin-kicker">{editing ? 'KAYDI DÜZENLE' : 'YENİ KAYIT'}</p><h2>{labelize(selected)}</h2><div className="form-grid">{columns.map((column) => <label key={column.column_name}>{labelize(column.column_name)}{column.extra.includes('auto_increment') && !editing ? <small>Otomatik oluşturulur</small> : <input disabled={Boolean(column.extra.includes('auto_increment') && !editing)} type={column.data_type.includes('int') || column.data_type.includes('decimal') ? 'number' : column.data_type.includes('date') || column.data_type.includes('time') ? 'datetime-local' : 'text'} value={form[column.column_name] == null ? '' : String(form[column.column_name])} onChange={(event) => setForm({ ...form, [column.column_name]: event.target.value })} />}</label>)}</div><button className="admin-primary full" type="submit">Kaydet</button></form></div> : null}
  </div>
}

function LegacyReports({ tables }: { tables: TableInfo[] }) {
  const [summary, setSummary] = useState<Record<string, number>>({})
  useEffect(() => { Promise.all(['users', 'students', 'courses', 'enrollments', 'support_requests', 'payments'].map(async (table) => { const response = await fetch(`/api/admin/tables/${table}`); const data = await response.json(); return [table, (data.rows ?? []).length] as const })).then((values) => setSummary(Object.fromEntries(values))).catch(() => undefined) }, [])
  const cards = [{ key: 'users', label: 'Kullanıcılar', note: 'toplam hesap', color: 'coral' }, { key: 'students', label: 'Öğrenciler', note: 'aktif öğrenen profili', color: 'blue' }, { key: 'courses', label: 'Eğitimler', note: 'katalogdaki program', color: 'yellow' }, { key: 'enrollments', label: 'Kayıtlar', note: 'eğitim katılımı', color: 'green' }]
  return <section className="admin-content"><div className="report-intro"><div><p className="admin-kicker">ÖRNEK RAPOR GÖRÜNÜMLERİ</p><h2>Veriden içgörüye.</h2><p>Rapor kartları canlı API tablolarındaki kayıt sayılarından beslenir.</p></div><div className="report-period">ARALIK 2026<br /><strong>Güncel</strong></div></div><div className="report-card-grid">{cards.map((card) => <div className={'report-card ' + card.color} key={card.key}><span>{card.label}</span><strong>{summary[card.key] ?? '—'}</strong><small>{card.note}</small><i>↗</i></div>)}</div><div className="report-lower"><div className="report-panel"><div className="report-panel-title"><div><p className="admin-kicker">OPERASYONEL GÖRÜNÜM</p><h3>İş akışı yoğunluğu</h3></div><span>CANLI API</span></div>{[{ label: 'Destek talepleri', key: 'support_requests', color: 'coral' }, { label: 'Ödeme kayıtları', key: 'payments', color: 'blue' }, { label: 'Kurs kayıtları', key: 'enrollments', color: 'yellow' }].map((item) => <div className="bar-row" key={item.key}><span>{item.label}</span><b>{summary[item.key] ?? 0}</b><i className={item.color} style={{ width: `${Math.min(100, (summary[item.key] ?? 0) * 12 + 8)}%` }} /></div>)}</div><div className="report-panel report-note"><span className="report-quote">“</span><h3>Yönetim notu</h3><p>Veritabanındaki her tablo, içerik yönetimi ekranından güncellenebilir. Yeni rapor tipleri <b>report_snapshots</b> tablosuyla genişletilebilir.</p><span className="admin-kicker">ATÖLYE 34 ADMIN</span></div></div><p className="report-footnote">{tables.length} tablo API üzerinden yönetilebilir · Son veri okuması: şimdi</p></section>
}

function Reports({ tables }: { tables: TableInfo[] }) {
  return <ReportExplorer tableCount={tables.length} />
}
