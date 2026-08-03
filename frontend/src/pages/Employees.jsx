import { useEffect, useState } from 'react'
import { Plus, UserX, UserCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useI18n } from '../context/I18nContext'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import { Field, Input, Select, Button } from '../components/Form'
import { EmptyState, Spinner } from '../components/States'

export default function Employees() {
  const { t } = useI18n()
  const [items, setItems] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'agent' })

  const load = () => api.get('/users').then((res) => setItems(res.data))

  useEffect(() => { load() }, [])

  const openNew = () => {
    setForm({ name: '', email: '', password: '', role: 'agent' })
    setModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/users', form)
      toast.success('Employee account created')
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not create employee')
    }
  }

  const toggleActive = async (u) => {
    await api.patch(`/users/${u.id}/${u.is_active ? 'deactivate' : 'activate'}`)
    toast.success(u.is_active ? 'Deactivated' : 'Activated')
    load()
  }

  return (
    <div>
      <PageHeader
        title={t('employees')}
        subtitle="Administrators and agents with platform access."
        action={
          <Button onClick={openNew}>
            <Plus size={16} /> New Employee
          </Button>
        }
      />

      {items === null ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl divide-y divide-slate-300/20 dark:divide-ink-600/20">
          {items.map((u) => (
            <div key={u.id} className="px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gold-100 dark:bg-ink-700 flex items-center justify-center font-display font-semibold text-xs text-gold-700 dark:text-gold-400">
                  {u.name[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-ink-900 dark:text-paper">{u.name}</p>
                  <p className="text-xs text-slate-400">{u.email} · <span className="capitalize">{u.role}</span></p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-medium ${u.is_active ? 'text-sage-600' : 'text-rust-500'}`}>
                  {u.is_active ? 'Active' : 'Inactive'}
                </span>
                <button
                  onClick={() => toggleActive(u)}
                  className="p-1.5 rounded-lg hover:bg-slate-300/30 dark:hover:bg-ink-700 text-slate-400 hover:text-ink-900 dark:hover:text-paper transition-colors"
                  title={u.is_active ? 'Deactivate' : 'Activate'}
                >
                  {u.is_active ? <UserX size={15} /> : <UserCheck size={15} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Employee">
        <form onSubmit={handleSubmit}>
          <Field label={t('name')}>
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label={t('email')}>
            <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label={t('password')}>
            <Input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          <Field label={t('role')}>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="agent">Agent</option>
              <option value="admin">Administrator</option>
            </Select>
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
