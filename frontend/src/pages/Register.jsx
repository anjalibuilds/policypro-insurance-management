import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { Field, Input, Button } from '../components/Form'

export default function Register() {
  const { register, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const res = await register({ ...form, role: 'customer' })
    if (res.ok) {
      toast.success('Account created!')
      navigate('/')
    } else {
      setError(res.error)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper dark:bg-ink-950 px-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-white/70 dark:bg-ink-900/60 border border-slate-300/40 dark:border-ink-600/40 rounded-2xl p-8"
      >
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-lg bg-ink-900 dark:bg-gold-500 flex items-center justify-center text-gold-500 dark:text-ink-950">
            <ShieldCheck size={19} strokeWidth={2.2} />
          </div>
          <p className="font-display font-semibold text-lg text-ink-900 dark:text-paper">PolicyPro</p>
        </div>

        <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-paper mb-1">Create your account</h1>
        <p className="text-sm text-slate-400 mb-6">Register as a customer to manage your own policies.</p>

        <form onSubmit={handleSubmit}>
          <Field label="Full name">
            <Input required value={form.name} onChange={set('name')} placeholder="Jordan Lee" />
          </Field>
          <Field label="Email">
            <Input type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={set('phone')} placeholder="+91 98765 43210" />
          </Field>
          <Field label="Password">
            <Input type="password" required minLength={6} value={form.password} onChange={set('password')} placeholder="At least 6 characters" />
          </Field>

          {error && (
            <p className="text-sm text-rust-500 bg-rust-100 dark:bg-rust-500/10 rounded-lg px-3 py-2 mb-4">{error}</p>
          )}

          <Button type="submit" disabled={loading} className="w-full mt-2">
            {loading ? 'Creating account…' : 'Create account'}
            <ArrowRight size={16} />
          </Button>
        </form>

        <p className="text-sm text-slate-400 mt-6 text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-ink-900 dark:text-gold-400 font-medium hover:underline">
            Log in
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
