import { Inbox, Loader2 } from 'lucide-react'
import { useI18n } from '../context/I18nContext'

export function EmptyState({ label }) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
      <Inbox size={32} strokeWidth={1.4} className="mb-3 opacity-60" />
      <p className="text-sm">{label || t('no_results')}</p>
    </div>
  )
}

export function Spinner() {
  const { t } = useI18n()
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-slate-400">
      <Loader2 size={18} className="animate-spin" />
      <span className="text-sm">{t('loading')}</span>
    </div>
  )
}
