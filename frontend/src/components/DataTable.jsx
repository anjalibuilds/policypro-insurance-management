import { ChevronLeft, ChevronRight } from 'lucide-react'
import { EmptyState, Spinner } from './States'

export default function DataTable({ columns, rows, loading, page, pages, onPageChange }) {
  if (loading) return <Spinner />
  if (!rows || rows.length === 0) return <EmptyState />

  return (
    <div className="bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-300/40 dark:border-ink-600/40">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="text-left px-5 py-3.5 text-[11px] uppercase tracking-wide font-semibold text-slate-400 whitespace-nowrap"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={row.id ?? i}
                className="border-b border-slate-300/20 dark:border-ink-600/20 last:border-0 hover:bg-slate-300/10 dark:hover:bg-ink-800/40 transition-colors"
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-5 py-3.5 text-ink-800 dark:text-slate-200 whitespace-nowrap">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-300/40 dark:border-ink-600/40">
          <p className="text-xs text-slate-400">
            Page {page} of {pages}
          </p>
          <div className="flex gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="p-1.5 rounded-lg border border-slate-300/60 dark:border-ink-600/60 disabled:opacity-40 hover:bg-slate-300/20 dark:hover:bg-ink-700 transition-colors"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              disabled={page >= pages}
              onClick={() => onPageChange(page + 1)}
              className="p-1.5 rounded-lg border border-slate-300/60 dark:border-ink-600/60 disabled:opacity-40 hover:bg-slate-300/20 dark:hover:bg-ink-700 transition-colors"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
