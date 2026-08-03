import { useEffect, useState, useCallback } from 'react'
import { Plus, RefreshCcw, XCircle, QrCode, FileDown } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import PageHeader from '../components/PageHeader'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import Stamp from '../components/Stamp'
import { Field, Input, Select, Button } from '../components/Form'

const POLICY_TYPES = ['Health', 'Life', 'Vehicle', 'Home', 'Travel']
const emptyForm = { customer_id: '', policy_type: 'Health', premium_amount: '', start_date: '', end_date: '' }

export default function Policies() {
  const { user } = useAuth()
  const { t } = useI18n()
  const canManage = ['admin', 'agent'].includes(user?.role)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [customers, setCustomers] = useState([])

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const [qrOpen, setQrOpen] = useState(false)
  const [qrImage, setQrImage] = useState(null)
  const [qrPolicy, setQrPolicy] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    api
      .get('/policies', { params: { status: status || undefined, page, per_page: 8 } })
      .then((res) => {
        setItems(res.data.items)
        setPages(res.data.pages)
      })
      .finally(() => setLoading(false))
  }, [status, page])

  useEffect(load, [load])

  useEffect(() => {
    if (canManage) {
      api.get('/customers', { params: { per_page: 100 } }).then((res) => setCustomers(res.data.items))
    }
  }, [canManage])

  const openNew = () => {
    setForm(emptyForm)
    setModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/policies', { ...form, customer_id: Number(form.customer_id), premium_amount: Number(form.premium_amount) })
      toast.success('Policy created')
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not create policy')
    }
  }

  const handleRenew = async (p) => {
    await api.post(`/policies/${p.id}/renew`)
    toast.success(`${p.policy_number} renewed`)
    load()
  }

  const handleCancel = async (p) => {
    if (!confirm(`Cancel policy ${p.policy_number}?`)) return
    await api.post(`/policies/${p.id}/cancel`)
    toast.success('Policy cancelled')
    load()
  }

  const showQr = async (p) => {
    setQrPolicy(p)
    setQrOpen(true)
    setQrImage(null)
    const res = await api.get(`/policies/${p.id}/qr`)
    setQrImage(res.data.qr_code)
  }

  const downloadCertificate = async (p) => {
    const res = await api.get(`/policies/${p.id}/certificate`, { responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([res.data]))
    const a = document.createElement('a')
    a.href = url
    a.download = `${p.policy_number}_certificate.pdf`
    a.click()
  }

  const columns = [
    { key: 'policy_number', header: t('policy_number'), render: (r) => <span className="font-mono text-xs">{r.policy_number}</span> },
    { key: 'customer_name', header: t('customers') },
    { key: 'policy_type', header: t('policy_type') },
    { key: 'premium_amount', header: t('premium_amount'), render: (r) => `₹${r.premium_amount.toLocaleString('en-IN')}` },
    { key: 'end_date', header: t('end_date') },
    { key: 'status', header: t('status'), render: (r) => <Stamp status={r.status} /> },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <div className="flex items-center gap-1 justify-end">
          <button onClick={() => showQr(r)} title={t('view_qr')} className="p-1.5 rounded-lg hover:bg-slate-300/30 dark:hover:bg-ink-700 text-slate-400 hover:text-ink-900 dark:hover:text-paper transition-colors">
            <QrCode size={15} />
          </button>
          <button onClick={() => downloadCertificate(r)} title={t('view_certificate')} className="p-1.5 rounded-lg hover:bg-slate-300/30 dark:hover:bg-ink-700 text-slate-400 hover:text-ink-900 dark:hover:text-paper transition-colors">
            <FileDown size={15} />
          </button>
          {canManage && r.status !== 'cancelled' && (
            <>
              <button onClick={() => handleRenew(r)} title={t('renew')} className="p-1.5 rounded-lg hover:bg-sage-600/10 text-slate-400 hover:text-sage-600 transition-colors">
                <RefreshCcw size={15} />
              </button>
              <button onClick={() => handleCancel(r)} title={t('cancel_policy')} className="p-1.5 rounded-lg hover:bg-rust-500/10 text-slate-400 hover:text-rust-500 transition-colors">
                <XCircle size={15} />
              </button>
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('policies')}
        subtitle="Active, expired and cancelled coverage across the book."
        action={
          canManage && (
            <Button onClick={openNew}>
              <Plus size={16} /> {t('new_policy')}
            </Button>
          )
        }
      />

      <div className="flex gap-2 mb-5">
        {['', 'active', 'expired', 'cancelled'].map((s) => (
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t('new_policy')}>
        <form onSubmit={handleSubmit}>
          <Field label={t('customers')}>
            <Select required value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
              <option value="">Select customer…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name} — {c.email}</option>
              ))}
            </Select>
          </Field>
          <Field label={t('policy_type')}>
            <Select value={form.policy_type} onChange={(e) => setForm({ ...form, policy_type: e.target.value })}>
              {POLICY_TYPES.map((ty) => <option key={ty} value={ty}>{ty}</option>)}
            </Select>
          </Field>
          <Field label={t('premium_amount')}>
            <Input type="number" min="1" step="0.01" required value={form.premium_amount} onChange={(e) => setForm({ ...form, premium_amount: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('start_date')}>
              <Input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </Field>
            <Field label={t('end_date')}>
              <Input type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</Button>
            <Button type="submit">{t('save')}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title="Policy Verification QR" width="max-w-sm">
        <div className="flex flex-col items-center text-center">
          {qrImage ? (
            <img src={qrImage} alt="Policy QR" className="w-48 h-48 rounded-lg border border-slate-300/50 dark:border-ink-600/50" />
          ) : (
            <div className="w-48 h-48 rounded-lg bg-slate-300/20 dark:bg-ink-800 animate-pulse" />
          )}
          <p className="font-mono text-sm mt-4 text-ink-900 dark:text-paper">{qrPolicy?.policy_number}</p>
          <p className="text-xs text-slate-400 mt-1">Scan to verify policy authenticity</p>
        </div>
      </Modal>
    </div>
  )
}
