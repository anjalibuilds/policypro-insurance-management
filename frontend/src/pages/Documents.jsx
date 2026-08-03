import { useEffect, useState, useCallback } from 'react'
import { Upload, Download, Trash2, FileText, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import { EmptyState, Spinner } from '../components/States'
import { Field, Select, Button } from '../components/Form'

const CATEGORIES = [
  { value: 'identity', label: 'Identity Document' },
  { value: 'policy', label: 'Policy Document' },
  { value: 'claim', label: 'Claim Supporting Document' },
]

export default function Documents() {
  const { user } = useAuth()
  const { t } = useI18n()
  const canManage = ['admin', 'agent'].includes(user?.role)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [customers, setCustomers] = useState([])
  const [customerId, setCustomerId] = useState('')

  const [uploadOpen, setUploadOpen] = useState(false)
  const [form, setForm] = useState({ customer_id: '', category: 'identity' })
  const [file, setFile] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    const params = {}
    if (customerId) params.customer_id = customerId
    else if (user?.customer_id) params.customer_id = user.customer_id
    api.get('/documents', { params }).then((res) => setItems(res.data)).finally(() => setLoading(false))
  }, [customerId, user])

  useEffect(load, [load])

  useEffect(() => {
    if (canManage) {
      api.get('/customers', { params: { per_page: 100 } }).then((res) => setCustomers(res.data.items))
    }
  }, [canManage])

  const openUpload = () => {
    setForm({ customer_id: user?.customer_id || customerId || '', category: 'identity' })
    setFile(null)
    setUploadOpen(true)
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    fd.append('customer_id', form.customer_id)
    fd.append('category', form.category)
    try {
      await api.post('/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Document uploaded')
      setUploadOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed')
    }
  }

  const handleDownload = async (doc) => {
    const res = await api.get(`/documents/${doc.id}/download`, { responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([res.data]))
    const a = document.createElement('a')
    a.href = url
    a.download = doc.file_name
    a.click()
  }

  const handleDelete = async (doc) => {
    if (!confirm('Delete this document?')) return
    await api.delete(`/documents/${doc.id}`)
    toast.success('Document deleted')
    load()
  }

  return (
    <div>
      <PageHeader
        title={t('documents')}
        subtitle="Identity, policy, and claim documents on file."
        action={
          <Button onClick={openUpload}>
            <Upload size={16} /> {t('upload')}
          </Button>
        }
      />

      {canManage && (
        <div className="relative mb-5 max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="pl-10">
            <option value="">All customers</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((doc) => (
            <div
              key={doc.id}
              className="bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-5 flex flex-col"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-gold-100 dark:bg-ink-700 text-gold-600 dark:text-gold-400 flex items-center justify-center shrink-0">
                  <FileText size={18} strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-900 dark:text-paper truncate">{doc.file_name}</p>
                  <p className="text-[11px] text-slate-400 capitalize">{doc.doc_category} · {new Date(doc.uploaded_at).toLocaleDateString()}</p>
                </div>
              </div>
              {doc.ocr_text && (
                <p className="text-xs text-slate-400 bg-slate-300/10 dark:bg-ink-800 rounded-lg p-2.5 mb-3 line-clamp-3">
                  <span className="font-semibold text-ink-700 dark:text-slate-300">OCR: </span>{doc.ocr_text}
                </p>
              )}
              <div className="flex gap-2 mt-auto pt-2">
                <Button variant="secondary" onClick={() => handleDownload(doc)} className="flex-1 !py-2 text-xs">
                  <Download size={13} /> {t('download')}
                </Button>
                <button onClick={() => handleDelete(doc)} className="p-2 rounded-lg text-slate-400 hover:text-rust-500 hover:bg-rust-500/10 transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Document">
        <form onSubmit={handleUpload}>
          {canManage && (
            <Field label={t('customers')}>
              <Select required value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                <option value="">Select customer…</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
          )}
          <Field label="Category">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
          </Field>
          <Field label="File (PDF, image, or Word doc)">
            <input
              type="file"
              required
              onChange={(e) => setFile(e.target.files[0])}
              className="w-full text-sm file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-ink-900 file:text-paper dark:file:bg-gold-500 dark:file:text-ink-950 file:text-sm file:font-medium"
            />
          </Field>
          <p className="text-[11px] text-slate-400 mb-2">
            Images are automatically scanned with OCR to extract text for verification.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button type="button" variant="secondary" onClick={() => setUploadOpen(false)}>{t('cancel')}</Button>
            <Button type="submit"><Upload size={15} /> {t('upload')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
