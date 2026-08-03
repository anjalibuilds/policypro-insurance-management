import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import { Field, Input, Button } from '../components/Form'

export default function Login() {
  const { login, loading } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const res = await login(email, password)

    if (res.ok) {
      toast.success('Welcome back!')
      navigate('/')
    } else {
      setError(res.error)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8"
      >

        {/* Logo */}

        <div className="flex flex-col items-center mb-8">

          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-md">
            <ShieldCheck size={28} />
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mt-4">
            PolicyPro
          </h2>

          <p className="text-gray-500 text-sm mt-1">
            Insurance Management Platform
          </p>

        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {t('welcome_back')}
        </h1>

        <p className="text-gray-500 mb-8">
          {t('sign_in_sub')}
        </p>

        <form onSubmit={handleSubmit}>

          <Field label={t('email')}>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </Field>

          <Field label={t('password')}>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </Field>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm mb-4">
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full mt-2"
          >
            {loading ? 'Signing in...' : t('login')}
            <ArrowRight size={16} />
          </Button>

        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          New here?{' '}
          <Link
            to="/register"
            className="text-blue-600 font-semibold hover:underline"
          >
            {t('register')}
          </Link>
        </p>

      </motion.div>

    </div>
  )
}