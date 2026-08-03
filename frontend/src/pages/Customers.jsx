import { useEffect, useState, useCallback } from 'react'
import { Search, Plus, Pencil, Trash2, History } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import PageHeader from '../components/PageHeader'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import { Field, Input, Button } from '../components/Form'

const emptyForm = { name: '', email: '', phone: '', address: '', dob: '' }

export default function Customers() {
  const { user } = useAuth()
  const { t } = useI18n()
  const canManage = ['admin', 'agent'].includes(user?.role)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyData, setHistoryData] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    api
      .get('/customers', { params: { q, page, per_page: 8 } })
      .then((res) => {
        setItems(res.data.items)
        setPages(res.data.pages)
      })
      .finally(() => setLoading(false))
  }, [q, page])

  useEffect(() => {
    const timer = setTimeout(load, 250)
    return () => clearTimeout(timer)
  }, [load])

  const openNew = () => {
    setEditing(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  const openEdit = (c) => {
    setEditing(c)
    setForm({ name: c.name, email: c.email, phone: c.phone || '', address: c.address || '', dob: c.dob || '' })
    setModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) {
        await api.put(`/customers/${editing.id}`, form)
        toast.success('Customer updated')
      } else {
        await api.post('/customers', form)
        toast.success('Customer registered')
      }
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Something went wrong')
    }
  }

  const handleDelete = async (c) => {
    if (!confirm(`Remove ${c.name} from records?`)) return
    try {
      await api.delete(`/customers/${c.id}`)
      toast.success('Customer removed')
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete')
    }
  }

  const openHistory = async (c) => {
    setHistoryOpen(true)
    setHistoryData(null)
    const res = await api.get(`/customers/${c.id}/history`)
    setHistoryData(res.data)
  }

  const columns = [
    { key: 'name', header: t('name'), render: (r) => <span className="font-medium text-ink-900 dark:text-paper">{r.name}</span> },
    { key: 'email', header: t('email') },
    { key: 'phone', header: t('phone'), render: (r) => r.phone || '—' },
    { key: 'policy_count', header: t('policies'), render: (r) => <span className="font-mono">{r.policy_count}</span> },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <div className="flex items-center gap-1 justify-end">
          <button onClick={() => openHistory(r)} title="History" className="p-1.5 rounded-lg hover:bg-slate-300/30 dark:hover:bg-ink-700 text-slate-400 hover:text-ink-900 dark:hover:text-paper transition-colors">
            <History size={15} />
          </button>
          {canManage && (
            <>
              <button onClick={() => openEdit(r)} title="Edit" className="p-1.5 rounded-lg hover:bg-slate-300/30 dark:hover:bg-ink-700 text-slate-400 hover:text-ink-900 dark:hover:text-paper transition-colors">
                <Pencil size={15} />
              </button>
              {user?.role === 'admin' && (
                <button onClick={() => handleDelete(r)} title="Delete" className="p-1.5 rounded-lg hover:bg-rust-500/10 text-slate-400 hover:text-rust-500 transition-colors">
                  <Trash2 size={15} />
                </button>
              )}
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('customers')}
        subtitle="Registered policyholders and their contact records."
        action={
          canManage && (
            <Button onClick={openNew}>
              <Plus size={16} /> {t('new_customer')}
            </Button>
          )
        }
      />

      <div className="relative mb-5 max-w-sm">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder={`${t('search')} name, email, phone…`} className="pl-10" />
      </div>

      <DataTable columns={columns} rows={items} loading={loading} page={page} pages={pages} onPageChange={setPage} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Customer' : t('new_customer')}>
        <form onSubmit={handleSubmit}>
          <Field label={t('name')}>
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label={t('email')}>
            <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label={t('phone')}>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label={t('address')}>
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <Field label="Date of birth">
            <Input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</Button>
            <Button type="submit">{t('save')}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Customer History" width="max-w-2xl">
        {!historyData ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : (
          <div className="space-y-6">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400 font-semibold mb-2">Policies ({historyData.policies.length})</p>
              {historyData.policies.length === 0 && <p className="text-sm text-slate-400">No policies yet.</p>}
              <ul className="space-y-1.5">
                {historyData.policies.map((p) => (
                  <li key={p.id} className="text-sm flex justify-between font-mono border-b border-slate-300/20 dark:border-ink-600/20 pb-1.5">
                    <span>{p.policy_number} · {p.policy_type}</span>
                    <span className="capitalize">{p.status}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400 font-semibold mb-2">Claims ({historyData.claims.length})</p>
              {historyData.claims.length === 0 && <p className="text-sm text-slate-400">No claims filed.</p>}
              <ul className="space-y-1.5">
                {historyData.claims.map((c) => (
                  <li key={c.id} className="text-sm flex justify-between border-b border-slate-300/20 dark:border-ink-600/20 pb-1.5">
                    <span>₹{c.claim_amount.toLocaleString('en-IN')} — {c.reason.slice(0, 40)}</span>
                    <span className="capitalize">{c.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
