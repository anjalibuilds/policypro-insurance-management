import { useEffect, useState, useCallback } from 'react'
import { Plus, Check, X, ShieldCheck, Paperclip, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import PageHeader from '../components/PageHeader'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import Stamp from '../components/Stamp'
import { Field, Input, Select, TextArea, Button } from '../components/Form'

export default function Claims() {
  const { user } = useAuth()
  const { t } = useI18n()
  const canReview = ['admin', 'agent'].includes(user?.role)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [policies, setPolicies] = useState([])

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ policy_id: '', claim_amount: '', reason: '' })

  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewClaim, setReviewClaim] = useState(null)
  const [reviewNotes, setReviewNotes] = useState('')

  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadClaim, setUploadClaim] = useState(null)
  const [file, setFile] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    api
      .get('/claims', { params: { status: status || undefined, page, per_page: 8 } })
      .then((res) => { setItems(res.data.items); setPages(res.data.pages) })
      .finally(() => setLoading(false))
  }, [status, page])

  useEffect(load, [load])

  useEffect(() => {
    api.get('/policies', { params: { status: 'active', per_page: 100 } }).then((res) => setPolicies(res.data?.items || []))
  }, [])

  const openNew = () => {
    setForm({ policy_id: '', claim_amount: '', reason: '' })
    setModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/claims', { ...form, policy_id: Number(form.policy_id), claim_amount: Number(form.claim_amount) })
      toast.success('Claim submitted')
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not submit claim')
    }
  }

  const openReview = (c, presetStatus) => {
    setReviewClaim({ ...c, presetStatus })
    setReviewNotes('')
    setReviewOpen(true)
  }

  const submitReview = async () => {
    try {
      await api.patch(`/claims/${reviewClaim.id}/review`, { status: reviewClaim.presetStatus, review_notes: reviewNotes })
      toast.success(`Claim ${reviewClaim.presetStatus}`)
      setReviewOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update claim')
    }
  }

  const openUpload = (c) => {
    setUploadClaim(c)
    setFile(null)
    setUploadOpen(true)
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    try {
      await api.post(`/claims/${uploadClaim.id}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Document attached')
      setUploadOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed')
    }
  }

  const columns = [
    { key: 'policy_number', header: t('policy_number'), render: (r) => <span className="font-mono text-xs">{r.policy_number}</span> },
    { key: 'customer_name', header: t('customers') },
    { key: 'claim_amount', header: t('claim_amount'), render: (r) => `₹${r.claim_amount.toLocaleString('en-IN')}` },
    { key: 'reason', header: t('reason'), render: (r) => <span className="max-w-[220px] truncate block">{r.reason}</span> },
    { key: 'document_count', header: '📎', render: (r) => r.document_count },
    { key: 'status', header: t('status'), render: (r) => <Stamp status={r.status} /> },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <div className="flex items-center gap-1 justify-end">
          <button onClick={() => openUpload(r)} title="Attach document" className="p-1.5 rounded-lg hover:bg-slate-300/30 dark:hover:bg-ink-700 text-slate-400 hover:text-ink-900 dark:hover:text-paper transition-colors">
            <Paperclip size={15} />
          </button>
          {canReview && r.status === 'pending' && (
            <button onClick={() => openReview(r, 'verified')} title={t('verify')} className="p-1.5 rounded-lg hover:bg-gold-500/10 text-slate-400 hover:text-gold-600 transition-colors">
              <ShieldCheck size={15} />
            </button>
          )}
          {canReview && ['pending', 'verified'].includes(r.status) && (
            <>
              <button onClick={() => openReview(r, 'approved')} title={t('approve')} className="p-1.5 rounded-lg hover:bg-sage-600/10 text-slate-400 hover:text-sage-600 transition-colors">
                <Check size={15} />
              </button>
              <button onClick={() => openReview(r, 'rejected')} title={t('reject')} className="p-1.5 rounded-lg hover:bg-rust-500/10 text-slate-400 hover:text-rust-500 transition-colors">
                <X size={15} />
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
        title={t('claims')}
        subtitle="Submitted claims moving through verification and settlement."
        action={
          <Button onClick={openNew}>
            <Plus size={16} /> {t('submit_claim')}
          </Button>
        }
      />

      <div className="flex gap-2 mb-5 flex-wrap">
        {['', 'pending', 'verified', 'approved', 'rejected'].map((s) => (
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t('submit_claim')}>
        <form onSubmit={handleSubmit}>
          <Field label={t('policies')}>
            <Select required value={form.policy_id} onChange={(e) => setForm({ ...form, policy_id: e.target.value })}>
              <option value="">Select active policy…</option>
              {policies.map((p) => (
                <option key={p.id} value={p.id}>{p.policy_number} — {p.customer_name}</option>
              ))}
            </Select>
          </Field>
          <Field label={t('claim_amount')}>
            <Input type="number" min="1" step="0.01" required value={form.claim_amount} onChange={(e) => setForm({ ...form, claim_amount: e.target.value })} />
          </Field>
          <Field label={t('reason')}>
            <TextArea required rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Describe what happened…" />
          </Field>
          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</Button>
            <Button type="submit">{t('save')}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={reviewOpen} onClose={() => setReviewOpen(false)} title={`Mark claim as ${reviewClaim?.presetStatus}`}>
        <Field label="Review notes">
          <TextArea rows={3} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} placeholder="Optional notes for the record…" />
        </Field>
        <div className="flex justify-end gap-2 mt-6">
          <Button type="button" variant="secondary" onClick={() => setReviewOpen(false)}>{t('cancel')}</Button>
          <Button onClick={submitReview}>{t('save')}</Button>
        </div>
      </Modal>

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Attach Supporting Document">
        <form onSubmit={handleUpload}>
          <Field label="File (PDF, image, or Word doc)">
            <input
              type="file"
              required
              onChange={(e) => setFile(e.target.files[0])}
              className="w-full text-sm file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-ink-900 file:text-paper dark:file:bg-gold-500 dark:file:text-ink-950 file:text-sm file:font-medium"
            />
          </Field>
          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="secondary" onClick={() => setUploadOpen(false)}>{t('cancel')}</Button>
            <Button type="submit"><Upload size={15} /> {t('upload')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
