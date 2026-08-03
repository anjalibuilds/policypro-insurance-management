import { motion } from 'framer-motion'

export default function StatCard({ label, value, icon: Icon, accent = 'ink', index = 0 }) {
  const accents = {
    ink: 'text-ink-700 dark:text-slate-300 bg-ink-900/5 dark:bg-paper/5',
    gold: 'text-gold-600 dark:text-gold-400 bg-gold-500/10',
    sage: 'text-sage-700 dark:text-sage-100 bg-sage-600/10',
    rust: 'text-rust-600 dark:text-rust-100 bg-rust-500/10',
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.4, ease: 'easeOut' }}
      className="relative bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-5 overflow-hidden"
    >
      <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl mb-4 ${accents[accent]}`}>
        {Icon && <Icon size={19} strokeWidth={1.8} />}
      </div>
      <p className="text-[13px] uppercase tracking-wide text-slate-400 font-medium mb-1">{label}</p>
      <p className="font-display text-2xl font-semibold text-ink-900 dark:text-paper tabular-nums">{value}</p>
    </motion.div>
  )
}
