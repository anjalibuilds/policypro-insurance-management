import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, children, width = 'max-w-lg' }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            className={`relative w-full ${width} bg-paper dark:bg-ink-900 rounded-2xl shadow-2xl border border-slate-300/40 dark:border-ink-600/40 max-h-[90vh] overflow-y-auto`}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-300/40 dark:border-ink-600/40">
              <h3 className="font-display text-lg font-semibold text-ink-900 dark:text-paper">{title}</h3>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full text-slate-400 hover:text-ink-900 dark:hover:text-paper hover:bg-slate-300/30 dark:hover:bg-ink-700 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
