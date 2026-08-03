import { useEffect, useState, useCallback } from 'react'
import { Plus, CreditCard, BellRing } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import PageHeader from '../components/PageHeader'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import Stamp from '../components/Stamp'
import { Field, Input, Select, Button } from '../components/Form'

export default function Premiums() {
  const { user } = useAuth()
  const { t } = useI18n()
  const canManage = ['admin', 'agent'].includes(user?.role)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [policies, setPolicies] = useState([])

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ policy_id: '', amount: '', due_date: '' })

  const load = useCallback(() => {
    setLoading(true)
    api
      .get('/premiums', { params: { status: status || undefined, page, per_page: 8 } })
      .then((res) => { setItems(res.data.items); setPages(res.data.pages) })
      .finally(() => setLoading(false))
  }, [status, page])

  useEffect(load, [load])

  useEffect(() => {
    if (canManage) api.get('/policies', { params: { per_page: 100 } }).then((res) => setPolicies(res.data.items))
  }, [canManage])

  const openNew = () => {
    setForm({ policy_id: '', amount: '', due_date: '' })
    setModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/premiums', { ...form, policy_id: Number(form.policy_id), amount: Number(form.amount) })
      toast.success('Premium schedule created')
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not create')
    }
  }

  const handlePay = async (p) => {
    await api.patch(`/premiums/${p.id}/pay`, {})
    toast.success('Marked as paid')
    load()
  }

  const handleRemind = async (p) => {
    const res = await api.post(`/premiums/${p.id}/remind`)
    toast.success(`Reminder sent via email${res.data.sms.status === 'sent' ? ' and SMS' : ''}`)
  }

  const columns = [
    { key: 'policy_number', header: t('policy_number'), render: (r) => <span className="font-mono text-xs">{r.policy_number}</span> },
    { key: 'customer_name', header: t('customers') },
    { key: 'amount', header: t('premium_amount'), render: (r) => `₹${r.amount.toLocaleString('en-IN')}` },
    { key: 'due_date', header: t('due_date') },
    { key: 'payment_date', header: 'Paid on', render: (r) => r.payment_date || '—' },
    { key: 'payment_status', header: t('status'), render: (r) => <Stamp status={r.payment_status} /> },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <div className="flex items-center gap-1 justify-end">
          {r.payment_status !== 'paid' && (
            <button onClick={() => handlePay(r)} title={t('pay_now')} className="p-1.5 rounded-lg hover:bg-sage-600/10 text-slate-400 hover:text-sage-600 transition-colors">
              <CreditCard size={15} />
            </button>
          )}
          {canManage && r.payment_status !== 'paid' && (
            <button onClick={() => handleRemind(r)} title={t('send_reminder')} className="p-1.5 rounded-lg hover:bg-gold-500/10 text-slate-400 hover:text-gold-600 transition-colors">
              <BellRing size={15} />
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('premiums')}
        subtitle="Payment schedule, due dates, and overdue tracking."
        action={
          canManage && (
            <Button onClick={openNew}>
              <Plus size={16} /> Schedule Premium
            </Button>
          )
        }
      />

      <div className="flex gap-2 mb-5">
        {['', 'pending', 'paid', 'overdue'].map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1) }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
              status === s
                ? 'bg-ink-900 text-paper dark:bg-gold-500 dark:text-ink-950'
                : 'bg-white/60 dark:bg-ink-900/60 text-slate-400 border border-slate-300/50 dark:border-ink-600/50 hover:text-ink-900 dark:hover:text-paper'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      <DataTable columns={columns} rows={items} loading={loading} page={page} pages={pages} onPageChange={setPage} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Premium">
        <form onSubmit={handleSubmit}>
          <Field label={t('policies')}>
            <Select required value={form.policy_id} onChange={(e) => setForm({ ...form, policy_id: e.target.value })}>
              <option value="">Select policy…</option>
              {policies.map((p) => (
                <option key={p.id} value={p.id}>{p.policy_number} — {p.customer_name}</option>
              ))}
            </Select>
          </Field>
          <Field label={t('premium_amount')}>
            <Input type="number" min="1" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </Field>
          <Field label={t('due_date')}>
            <Input type="date" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</Button>
            <Button type="submit">{t('save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
