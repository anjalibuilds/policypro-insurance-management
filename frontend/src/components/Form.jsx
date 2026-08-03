export function Field({ label, children, error }) {
  return (
    <div className="mb-4">
      <label className="block text-[13px] font-medium text-ink-700 dark:text-slate-300 mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-rust-500 mt-1">{error}</p>}
    </div>
  )
}

const baseClasses =
  'w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-ink-800 border border-slate-300/60 dark:border-ink-600/60 text-ink-900 dark:text-paper placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-500/50 focus:border-gold-500 transition-all text-sm'

export function Input(props) {
  return <input {...props} className={`${baseClasses} ${props.className || ''}`} />
}

export function Select({ children, ...props }) {
  return (
    <select {...props} className={`${baseClasses} ${props.className || ''}`}>
      {children}
    </select>
  )
}

export function TextArea(props) {
  return <textarea {...props} className={`${baseClasses} ${props.className || ''}`} />
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'bg-ink-900 hover:bg-ink-700 text-paper dark:bg-gold-500 dark:hover:bg-gold-400 dark:text-ink-950',
    secondary: 'bg-transparent border border-slate-300/70 dark:border-ink-600 text-ink-800 dark:text-paper hover:bg-slate-300/20 dark:hover:bg-ink-700',
    ghost: 'bg-transparent text-ink-700 dark:text-slate-300 hover:bg-slate-300/20 dark:hover:bg-ink-700',
    danger: 'bg-transparent border border-rust-500/50 text-rust-500 hover:bg-rust-500/10',
    success: 'bg-sage-600 hover:bg-sage-700 text-white',
  }
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  )
}
