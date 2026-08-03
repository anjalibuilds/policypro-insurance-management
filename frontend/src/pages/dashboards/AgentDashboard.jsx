import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Users, FileStack, Clock, ShieldCheck, UserPlus, FilePlus, ArrowUpRight } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import Stamp from '../../components/Stamp'
import { Button } from '../../components/Form'
import { EmptyState } from '../../components/States'

const PIE_COLORS = [
  '#EC4899',
  '#A855F7',
  '#F472B6',
  '#FB7185',
  '#C084FC',
]

export default function AgentDashboard({ data }) {
  const { user } = useAuth()
  const claimData = Object.entries(data.claim_counts || {}).map(([status, count]) => ({ status, count }))

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.name?.split(' ')[0]}`}
        subtitle="Your queue for today — claims to review, customers to manage, policies to write."
        action={
          <div className="flex gap-2">
            <Link to="/customers"><Button variant="secondary"><UserPlus size={15} /> Register Customer</Button></Link>
            <Link to="/policies"><Button><FilePlus size={15} /> Create Policy</Button></Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Customers" value={data.total_customers} icon={Users} accent="ink" index={0} />
        <StatCard label="Active Policies" value={data.active_policies} icon={FileStack} accent="sage" index={1} />
        <StatCard label="Expiring in 30 Days" value={data.expiring_soon} icon={Clock} accent="gold" index={2} />
        <StatCard label="Claims Pending Review" value={data.pending_claims?.length || 0} icon={ShieldCheck} accent="rust" index={3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.4 }}
          className="lg:col-span-3 bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-display font-semibold text-ink-900 dark:text-paper">Claims Awaiting Review</p>
              <p className="text-xs text-slate-400">Verify documents, then approve or reject</p>
            </div>
            <Link to="/claims" className="text-xs font-medium text-ink-700 dark:text-gold-400 flex items-center gap-1 hover:underline">
              View all <ArrowUpRight size={13} />
            </Link>
          </div>
          {(!data.pending_claims || data.pending_claims.length === 0) ? (
            <EmptyState label="No claims waiting on you right now." />
          ) : (
            <div className="space-y-1">
              {data.pending_claims.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-2.5 border-b border-slate-300/20 dark:border-ink-600/20 last:border-0 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-ink-900 dark:text-paper truncate">{c.customer_name} · <span className="font-mono text-xs">{c.policy_number}</span></p>
                    <p className="text-xs text-slate-400 truncate max-w-[280px]">{c.reason}</p>
                  </div>
                  <span className="font-mono text-xs shrink-0 ml-3">₹{c.claim_amount.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.4 }}
          className="lg:col-span-2 bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6"
        >
          <p className="font-display font-semibold text-ink-900 dark:text-paper mb-1">Claims by Status</p>
          <p className="text-xs text-slate-400 mb-5">Across the whole book</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={claimData} dataKey="count" nameKey="status" innerRadius={50} outerRadius={78} paddingAngle={3}>
                {claimData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #8B96A340', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26, duration: 0.4 }}
          className="lg:col-span-5 bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-display font-semibold text-ink-900 dark:text-paper">Overdue Premiums — Follow Up</p>
              <p className="text-xs text-slate-400">Customers who may need a reminder</p>
            </div>
            <Link to="/premiums" className="text-xs font-medium text-ink-700 dark:text-gold-400 flex items-center gap-1 hover:underline">
              View all <ArrowUpRight size={13} />
            </Link>
          </div>
          {(!data.overdue_premiums || data.overdue_premiums.length === 0) ? (
            <EmptyState label="No overdue premiums right now." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.overdue_premiums.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-slate-300/10 dark:bg-ink-800/60 text-sm">
                  <div>
                    <p className="font-medium text-ink-900 dark:text-paper">{p.customer_name}</p>
                    <p className="text-xs text-slate-400 font-mono">{p.policy_number} · Due {p.due_date}</p>
                  </div>
                  <Stamp status="overdue" />
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
