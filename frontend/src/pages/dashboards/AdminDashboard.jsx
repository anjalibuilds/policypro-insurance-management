import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { FileStack, Users, Wallet, UserCog, BarChart3 } from 'lucide-react'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import { Button } from '../../components/Form'

const PIE_COLORS = [
  '#EC4899',
  '#A855F7',
  '#F472B6',
  '#FB7185',
  '#C084FC',
]
export default function AdminDashboard({ data }) {
  const { user } = useAuth()

  const claimData = Object.entries(data.claim_counts || {}).map(
    ([status, count]) => ({
      status,
      count,
    })
  )

  const typeData = data.policy_type_breakdown || []

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.name?.split(' ')[0]}`}
        subtitle="Full business overview — policies, revenue, headcount and growth."
        action={
          <div className="flex gap-2">
            <Link to="/employees">
              <Button variant="secondary">
                <UserCog size={15} /> Manage Employees
              </Button>
            </Link>

            <Link to="/reports">
              <Button>
                <BarChart3 size={15} /> Generate Reports
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Active Policies"
          value={data.active_policies}
          icon={FileStack}
          accent="sage"
          index={0}
        />

        <StatCard
          label="Total Customers"
          value={data.total_customers}
          icon={Users}
          accent="ink"
          index={1}
        />

        <StatCard
          label="Employees"
          value={data.total_employees}
          icon={UserCog}
          accent="gold"
          index={2}
        />

        <StatCard
          label="Premium Collected"
          value={`₹${data.total_premium_collected.toLocaleString('en-IN')}`}
          icon={Wallet}
          accent="gold"
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Policy Portfolio */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="lg:col-span-3 bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6"
        >
          <p className="font-display font-semibold text-ink-900 dark:text-paper mb-1">
            Policy Portfolio by Type
          </p>

          <p className="text-xs text-slate-400 mb-5">
            Distribution of the book across product lines
          </p>

          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={typeData} margin={{ left: -20 }}>
              <CartesianGrid
                strokeDasharray="3 6"
                stroke="#8B96A340"
                vertical={false}
              />

              <XAxis
                dataKey="type"
                tick={{ fontSize: 12, fill: '#8B96A3' }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                tick={{ fontSize: 12, fill: '#8B96A3' }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  border: '1px solid #8B96A340',
                  fontSize: 12,
                }}
              />

              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {typeData.map((_, i) => (
                  <Cell
                    key={i}
                    fill={PIE_COLORS[i % PIE_COLORS.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Claims */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22, duration: 0.4 }}
          className="lg:col-span-2 bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-6"
        >
          <p className="font-display font-semibold text-ink-900 dark:text-paper mb-1">
            Claims by Status
          </p>

          <p className="text-xs text-slate-400 mb-5">
            Verification pipeline snapshot
          </p>

          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie
                data={claimData}
                dataKey="count"
                nameKey="status"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {claimData.map((_, i) => (
                  <Cell
                    key={i}
                    fill={PIE_COLORS[i % PIE_COLORS.length]}
                  />
                ))}
              </Pie>

              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  border: '1px solid #8B96A340',
                  fontSize: 12,
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="flex flex-wrap gap-3 justify-center mt-2">
            {claimData.map((c, i) => (
              <div
                key={c.status}
                className="flex items-center gap-1.5 text-xs text-slate-400 capitalize"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    background:
                      PIE_COLORS[i % PIE_COLORS.length],
                  }}
                />
                {c.status} ({c.count})
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}