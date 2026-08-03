import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { FileStack, Wallet, ClipboardList, FolderOpen, PlusCircle, ArrowUpRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import Stamp from '../../components/Stamp'
import { Button } from '../../components/Form'
import { EmptyState } from '../../components/States'

export default function CustomerDashboard({ data }) {
  const { user } = useAuth()

  if (data.no_profile) {
    return (
      <div>
        <PageHeader title={`Welcome, ${user?.name?.split(' ')[0]}`} subtitle="Your personal insurance summary." />
        <EmptyState label="No customer profile is linked to your account yet. Contact an agent to get set up." />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.name?.split(' ')[0]}`}
        subtitle="Your policies, dues and claims — all in one place."
        action={
          <div className="flex gap-2">
            <Link to="/premiums"><Button variant="secondary"><Wallet size={15} /> Pay Premium</Button></Link>
            <Link to="/claims"><Button><PlusCircle size={15} /> Submit Claim</Button></Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Active Policies" value={data.active_policies} icon={FileStack} accent="sage" index={0} />
        <StatCard label="Total Policies" value={data.total_policies} icon={FileStack} accent="ink" index={1} />
        <StatCard label="Payments Due" value={data.upcoming_premiums?.length || 0} icon={Wallet} accent="gold" index={2} />
        <StatCard label="Pending Claims" value={data.pending_claims} icon={ClipboardList} accent="rust" index={3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.4 }}
          className="bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <p className="font-display font-semibold text-ink-900 dark:text-paper">My Policies</p>
            <Link to="/policies" className="text-xs font-medium text-ink-700 dark:text-gold-400 flex items-center gap-1 hover:underline">
              View all <ArrowUpRight size={13} />
            </Link>
          </div>
          {data.policies.length === 0 ? (
            <EmptyState label="No policies yet — an agent will set these up for you." />
          ) : (
            <div className="space-y-1">
              {data.policies.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2.5 border-b border-slate-300/20 dark:border-ink-600/20 last:border-0 text-sm">
                  <div>
                    <p className="font-medium text-ink-900 dark:text-paper">{p.policy_type}</p>
                    <p className="text-xs text-slate-400 font-mono">{p.policy_number}</p>
                  </div>
                  <Stamp status={p.status} />
                </div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.4 }}
          className="bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <p className="font-display font-semibold text-ink-900 dark:text-paper">Upcoming Payments</p>
            <Link to="/premiums" className="text-xs font-medium text-ink-700 dark:text-gold-400 flex items-center gap-1 hover:underline">
              Pay now <ArrowUpRight size={13} />
            </Link>
          </div>
          {data.upcoming_premiums.length === 0 ? (
            <EmptyState label="You're all caught up — nothing due." />
          ) : (
            <div className="space-y-1">
              {data.upcoming_premiums.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2.5 border-b border-slate-300/20 dark:border-ink-600/20 last:border-0 text-sm">
                  <div>
                    <p className="font-medium text-ink-900 dark:text-paper">₹{p.amount.toLocaleString('en-IN')}</p>
                    <p className="text-xs text-slate-400 font-mono">{p.policy_number} · Due {p.due_date}</p>
                  </div>
                  <Stamp status={p.payment_status} />
                </div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26, duration: 0.4 }}
          className="lg:col-span-2 bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-display font-semibold text-ink-900 dark:text-paper">My Claims</p>
              <p className="text-xs text-slate-400">Track verification and approval status</p>
            </div>
            <Link to="/claims" className="text-xs font-medium text-ink-700 dark:text-gold-400 flex items-center gap-1 hover:underline">
              View all <ArrowUpRight size={13} />
            </Link>
          </div>
          {data.claims.length === 0 ? (
            <EmptyState label="No claims filed yet." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data.claims.map((c) => (
                <div key={c.id} className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-slate-300/10 dark:bg-ink-800/60 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-ink-900 dark:text-paper">₹{c.claim_amount.toLocaleString('en-IN')}</p>
                    <p className="text-xs text-slate-400 truncate max-w-[180px]">{c.reason}</p>
                  </div>
                  <Stamp status={c.status} />
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <div className="mt-5">
        <Link to="/documents" className="inline-flex items-center gap-2 text-sm text-ink-700 dark:text-gold-400 hover:underline">
          <FolderOpen size={15} /> Manage my documents
        </Link>
      </div>
    </div>
  )
}
