import { useEffect, useState } from 'react'
import { FileDown, FileSpreadsheet, ScrollText } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import PageHeader from '../components/PageHeader'
import { Button } from '../components/Form'
import { EmptyState, Spinner } from '../components/States'

export default function Reports() {
  const { user } = useAuth()
  const { t } = useI18n()
  const [logs, setLogs] = useState(null)
  const [exporting, setExporting] = useState('')

  useEffect(() => {
    if (user?.role === 'admin') {
      api.get('/reports/audit-logs').then((res) => setLogs(res.data)).catch(() => setLogs([]))
    }
  }, [user])

  const doExport = async (kind) => {
    setExporting(kind)
    try {
      const res = await api.get(`/reports/export/${kind}`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `business_report.${kind === 'pdf' ? 'pdf' : 'xlsx'}`
      a.click()
      toast.success(`${kind.toUpperCase()} report downloaded`)
    } catch {
      toast.error('Export failed')
    } finally {
      setExporting('')
    }
  }

  return (
    <div>
      <PageHeader title={t('reports')} subtitle="Export the full business snapshot, or audit every action taken on the platform." />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10 max-w-xl">
        <div className="bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6">
          <div className="w-10 h-10 rounded-xl bg-rust-100 dark:bg-rust-500/10 text-rust-500 flex items-center justify-center mb-4">
            <FileDown size={19} strokeWidth={1.8} />
          </div>
          <p className="font-display font-semibold text-ink-900 dark:text-paper mb-1">Monthly Business Report</p>
          <p className="text-xs text-slate-400 mb-4">Policies, claims, and summary stats as a formatted PDF.</p>
          <Button onClick={() => doExport('pdf')} disabled={exporting === 'pdf'} variant="secondary" className="w-full">
            {exporting === 'pdf' ? 'Generating…' : t('export_pdf')}
          </Button>
        </div>
        <div className="bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6">
          <div className="w-10 h-10 rounded-xl bg-sage-100 dark:bg-sage-600/10 text-sage-700 dark:text-sage-100 flex items-center justify-center mb-4">
            <FileSpreadsheet size={19} strokeWidth={1.8} />
          </div>
          <p className="font-display font-semibold text-ink-900 dark:text-paper mb-1">Full Data Export</p>
          <p className="text-xs text-slate-400 mb-4">Policies, claims, premiums and customers as an Excel workbook.</p>
          <Button onClick={() => doExport('excel')} disabled={exporting === 'excel'} variant="secondary" className="w-full">
            {exporting === 'excel' ? 'Generating…' : t('export_excel')}
          </Button>
        </div>
      </div>

      {user?.role === 'admin' && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <ScrollText size={17} className="text-slate-400" />
            <h2 className="font-display text-lg font-semibold text-ink-900 dark:text-paper">{t('audit_log')}</h2>
          </div>
          {logs === null ? (
            <Spinner />
          ) : logs.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl divide-y divide-slate-300/20 dark:divide-ink-600/20 max-h-[480px] overflow-y-auto">
              {logs.map((l) => (
                <div key={l.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-ink-900 dark:text-paper">{l.user_name}</span>
                    <span className="text-slate-400"> {l.action} </span>
                    <span className="font-mono text-xs text-ink-700 dark:text-slate-300">{l.entity_type}#{l.entity_id}</span>
                    {l.details && <span className="text-slate-400 text-xs"> — {l.details}</span>}
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0 ml-3">{new Date(l.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
