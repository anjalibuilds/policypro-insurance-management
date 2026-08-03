import { useEffect, useState } from 'react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/States'
import AdminDashboard from './dashboards/AdminDashboard'
import AgentDashboard from './dashboards/AgentDashboard'
import CustomerDashboard from './dashboards/CustomerDashboard'

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)

  useEffect(() => {
    setData(null)
    api.get('/reports/dashboard').then((res) => setData(res.data)).catch(() => {})
  }, [user?.role])

  if (!data) return <Spinner />

  if (user?.role === 'admin') return <AdminDashboard data={data} />
  if (user?.role === 'agent') return <AgentDashboard data={data} />
  return <CustomerDashboard data={data} />
}
