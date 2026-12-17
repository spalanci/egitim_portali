import { useEffect, useMemo, useState } from 'react'

type Report = { key: string; title: string; description: string; viewName: string; category: string; rows: Record<string, unknown>[]; rowCount: number }
const title = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (letter: string) => letter.toUpperCase())
const value = (item: unknown) => item === null || item === undefined || item === '' ? '—' : typeof item === 'object' ? JSON.stringify(item) : String(item)

export default function ReportExplorer({ tableCount }: { tableCount: number }) {
  const [reports, setReports] = useState<Report[]>([])
  const [selected, setSelected] = useState('course-performance')
  const [loading, setLoading] = useState(true)
  const current = reports.find((report) => report.key === selected) ?? reports[0]
  const columns = useMemo(() => current?.rows.length ? Object.keys(current.rows[0]) : [], [current])

  useEffect(() => {
    fetch('/api/admin/reports').then((response) => response.json()).then((payload: { reports: Report[] }) => setReports(payload.reports ?? [])).catch(() => setReports([])).finally(() => setLoading(false))
  }, [])

  return <section className="admin-content report-explorer"><div className="report-explorer-head"><div><p className="admin-kicker">VIEW TABANLI RAPORLAMA</p><h2>Analiz ve Rapor</h2><p>Soldan bir rapor seçin; sağ panelde API üzerinden okunan view çıktısını inceleyin.</p></div><div className="report-source"><span>●</span> CANLI VERİ<br /><small>{tableCount} tablo bağlı</small></div></div><div className="report-layout"><nav className="report-menu"><p>RAPOR BAŞLIKLARI</p>{reports.map((report, index) => <button key={report.key} className={current?.key === report.key ? 'active' : ''} onClick={() => setSelected(report.key)}><span className="report-index">0{index + 1}</span><span><strong>{report.title}</strong><small>{report.category} · {report.rowCount} satır</small></span><i>→</i></button>)}</nav><article className="report-detail">{loading ? <div className="admin-empty">Raporlar yükleniyor…</div> : current ? <><div className="report-detail-head"><div><span className="report-category">{current.category}</span><h3>{current.title}</h3><p>{current.description}</p></div><code>{current.viewName}</code></div><div className="report-meta"><span>SONUÇ SETİ <b>{current.rowCount}</b></span><span>VERİ KAYNAĞI <b>MariaDB / API</b></span></div>{current.rows.length === 0 ? <div className="admin-empty">Bu rapor için listelenecek kayıt bulunamadı.</div> : <div className="report-data-table"><table><thead><tr>{columns.map((column) => <th key={column}>{title(column)}</th>)}</tr></thead><tbody>{current.rows.map((row, index) => <tr key={index}>{columns.map((column) => <td key={column}>{value(row[column])}</td>)}</tr>)}</tbody></table></div>}</> : <div className="admin-empty">Rapor verisi bulunamadı.</div>}</article></div></section>
}
