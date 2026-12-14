
import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import {
  Wallet,
  ClipboardList,
  TrendingUp,
  TrendingDown,
  Receipt,
  CreditCard,
  Target,
  CalendarDays,
  Clock3,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  CheckCircle2,
  Circle,
  Sparkles,
  ChevronRight,
  CircleDollarSign,
} from 'lucide-react'
import { API_URL } from '../services/api'

const BASE_URL = `${API_URL}/api`

const money = (value = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)

const getArray = (data, key) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.[key])) return data[key]
  return []
}

const formatDate = (value, options = {}) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...options,
  })

const formatTime = (value) =>
  new Date(value).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })

const Dashboard = () => {
  const { user } = useAuth()

  const [data, setData] = useState({
    tasks: [],
    expenses: [],
    bills: [],
    subscriptions: [],
    goals: [],
    events: [],
  })

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const fetchDashboard = async (isRefresh = false) => {
    const token = localStorage.getItem('lifesyncToken')

    if (!token) {
      setError('Please log in again to view your dashboard.')
      setLoading(false)
      return
    }

    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    const endpoints = [
      { key: 'tasks', path: 'tasks', responseKey: 'tasks' },
      { key: 'expenses', path: 'expenses', responseKey: 'transactions' },
      { key: 'bills', path: 'bills', responseKey: 'bills' },
      { key: 'subscriptions', path: 'subscriptions', responseKey: 'subscriptions' },
      { key: 'goals', path: 'goals', responseKey: 'goals' },
      { key: 'events', path: 'calendar', responseKey: 'events' },
    ]

    try {
      const results = await Promise.allSettled(
        endpoints.map(async (item) => {
          const response = await fetch(`${BASE_URL}/${item.path}`, {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          })

          const result = await response.json()

          if (!response.ok) {
            throw new Error(result.message || `Unable to load ${item.key}`)
          }

          return {
            key: item.key,
            value: getArray(result, item.responseKey),
          }
        })
      )

      const updated = {
        tasks: [],
        expenses: [],
        bills: [],
        subscriptions: [],
        goals: [],
        events: [],
      }

      const failed = []

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          updated[result.value.key] = result.value.value
        } else {
          failed.push(endpoints[index].key)
        }
      })

      setData(updated)

      if (failed.length) {
        setError(`Some information could not be loaded: ${failed.join(', ')}.`)
      }
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [])

  const firstName = user?.name?.split(' ')[0] || 'there'

  const today = new Date()
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  const totalTasks = data.tasks.length

  const completedTasks = data.tasks.filter(
    (task) => task.status === 'Completed'
  ).length

  const remainingTasks = totalTasks - completedTasks

  const taskProgress = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0

  const todayTasks = data.tasks
    .filter((task) => {
      if (!task.dueDate) return false
      const date = new Date(task.dueDate)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      return key === todayKey
    })
    .slice(0, 4)

  const income = data.expenses
    .filter((item) => item.type === 'Income')
    .reduce((sum, item) => sum + Number(item.amount || 0), 0)

  const expenses = data.expenses
    .filter((item) => item.type === 'Expense')
    .reduce((sum, item) => sum + Number(item.amount || 0), 0)

  const balance = income - expenses

  const pendingBills = data.bills.filter(
    (bill) => bill.status === 'Pending'
  )

  const pendingBillAmount = pendingBills.reduce(
    (sum, bill) => sum + Number(bill.amount || 0),
    0
  )

  const activeSubscriptions = data.subscriptions.filter(
    (item) => item.status === 'Active'
  )

  const monthlySubscriptionSpend = activeSubscriptions.reduce(
    (sum, item) => {
      const amount = Number(item.amount || 0)

      if (item.billingCycle === 'Weekly') return sum + (amount * 52) / 12
      if (item.billingCycle === 'Yearly') return sum + amount / 12

      return sum + amount
    },
    0
  )

  const completedGoals = data.goals.filter(
    (goal) => goal.status === 'Completed'
  ).length

  const activeGoals = data.goals
    .filter((goal) => goal.status !== 'Completed')
    .slice(0, 4)

  const averageGoalProgress = data.goals.length
    ? Math.round(
        data.goals.reduce(
          (sum, goal) => sum + Number(goal.progress || 0),
          0
        ) / data.goals.length
      )
    : 0

  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)

  const upcomingEvents = data.events
    .filter(
      (event) =>
        event.startDate &&
        new Date(event.startDate) >= startOfToday
    )
    .sort(
      (a, b) => new Date(a.startDate) - new Date(b.startDate)
    )
    .slice(0, 4)

  const stats = [
    {
      label: 'Total tasks',
      value: totalTasks,
      detail: `${remainingTasks} remaining`,
      icon: ClipboardList,
      color: 'terracotta',
    },
    {
      label: 'Total income',
      value: money(income),
      detail: 'Recorded income',
      icon: TrendingUp,
      color: 'green',
    },
    {
      label: 'Total expenses',
      value: money(expenses),
      detail: 'Recorded expenses',
      icon: TrendingDown,
      color: 'orange',
    },
    {
      label: 'Pending bills',
      value: money(pendingBillAmount),
      detail: `${pendingBills.length} unpaid bills`,
      icon: Receipt,
      color: 'purple',
    },
    {
      label: 'Subscriptions',
      value: activeSubscriptions.length,
      detail: `${money(monthlySubscriptionSpend)} monthly`,
      icon: CreditCard,
      color: 'blue',
    },
    {
      label: 'Goal progress',
      value: `${averageGoalProgress}%`,
      detail: `${completedGoals} completed`,
      icon: Target,
      color: 'green',
    },
  ]

  const dateLabel = today.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="premium-dashboard">

      <style>{`
        .premium-dashboard {
          width: 100%;
          max-width: 1600px;
          margin: 0 auto;
          padding-bottom: 32px;
          color: #302b28;
          font-family: 'Manrope', sans-serif;
        }

        .premium-dashboard * {
          box-sizing: border-box;
        }

        .pd-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 25px;
        }

        .pd-eyebrow {
          color: #a74732;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.6px;
          text-transform: uppercase;
          margin-bottom: 8px;
        }

        .pd-header h1 {
          margin: 0 !important;
          padding: 0 !important;
          color: #302b28 !important;
          font-size: clamp(25px, 2.4vw, 32px) !important;
          font-weight: 800 !important;
          letter-spacing: -1.3px !important;
          line-height: 1.25;
        }

        .pd-header h1::after {
          display: none !important;
        }

        .pd-header p {
          color: #91877f;
          font-size: 13px;
          margin-top: 7px;
        }

        .pd-header-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .pd-date {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 11px 14px;
          background: #fff;
          border: 1px solid #eee7df;
          border-radius: 12px;
          color: #746960;
          font-size: 11px;
          font-weight: 700;
        }

        .pd-date svg {
          color: #a74732;
        }

        .pd-refresh {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 11px 14px;
          background: #fff;
          border: 1px solid #eee7df;
          border-radius: 12px;
          color: #8e3d2d;
          font-family: inherit;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: .2s ease;
        }

        .pd-refresh:hover {
          background: #fbf0eb;
          border-color: #e8c8ba;
        }

        .pd-refresh:disabled {
          opacity: .6;
          cursor: wait;
        }

        .pd-error {
          padding: 12px 15px;
          margin-bottom: 18px;
          background: #fff0ed;
          color: #a33c2b;
          border: 1px solid #f2d6ce;
          border-radius: 11px;
          font-size: 12px;
        }

        /* Main overview */

        .pd-overview {
          display: grid;
          grid-template-columns: minmax(0, 1.65fr) minmax(245px, .85fr);
          gap: 17px;
          margin-bottom: 19px;
        }

        .pd-balance {
          position: relative;
          min-height: 205px;
          padding: 25px 28px;
          overflow: hidden;
          border-radius: 19px;
          color: white;
          background: linear-gradient(120deg, #71301f 0%, #98412e 52%, #bd6c50 100%);
          box-shadow: 0 12px 28px rgba(112, 48, 31, .13);
        }

        .pd-balance::before {
          content: '';
          position: absolute;
          width: 270px;
          height: 270px;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 50%;
          right: -80px;
          top: -170px;
          box-shadow: 0 0 0 25px rgba(255,255,255,.035),
                      0 0 0 55px rgba(255,255,255,.025);
        }

        .pd-balance-top {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .pd-balance-label {
          color: rgba(255,255,255,.75);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1px;
          text-transform: uppercase;
        }

        .pd-balance-icon {
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: rgba(255,255,255,.14);
        }

        .pd-balance-value {
          position: relative;
          z-index: 1;
          margin-top: 12px;
          font-size: clamp(30px, 3vw, 38px);
          line-height: 1.2;
          font-weight: 800;
          letter-spacing: -1.4px;
        }

        .pd-balance-note {
          position: relative;
          z-index: 1;
          margin-top: 5px;
          font-size: 11px;
          color: rgba(255,255,255,.72);
        }

        .pd-balance-divider {
          position: relative;
          z-index: 1;
          height: 1px;
          background: rgba(255,255,255,.17);
          margin: 20px 0 15px;
        }

        .pd-balance-bottom {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 35px;
          flex-wrap: wrap;
        }

        .pd-balance-mini span {
          display: block;
          color: rgba(255,255,255,.68);
          font-size: 10px;
          margin-bottom: 5px;
        }

        .pd-balance-mini strong {
          font-size: 14px;
          font-weight: 800;
          color: #fff;
        }

        /* Focus panel */

        .pd-focus {
          padding: 21px;
          background: #fff;
          border: 1px solid #eee7df;
          border-radius: 19px;
          box-shadow: 0 4px 16px rgba(60,40,25,.035);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .pd-focus-title {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .pd-focus-title strong {
          font-size: 13px;
          font-weight: 800;
          color: #302b28;
        }

        .pd-focus-tag {
          padding: 5px 8px;
          border-radius: 20px;
          background: #f9eee9;
          color: #a74732;
          font-size: 9px;
          font-weight: 800;
        }

        .pd-focus-center {
          display: flex;
          align-items: center;
          gap: 17px;
          margin: 17px 0;
        }

        .pd-ring {
          width: 82px;
          height: 82px;
          flex-shrink: 0;
          position: relative;
        }

        .pd-ring svg {
          width: 100%;
          height: 100%;
          transform: rotate(-90deg);
        }

        .pd-ring circle {
          fill: none;
          stroke-width: 8;
        }

        .pd-ring-track {
          stroke: #f1ece7;
        }

        .pd-ring-progress {
          stroke: #a74732;
          stroke-linecap: round;
          transition: stroke-dashoffset .4s ease;
        }

        .pd-ring-value {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          color: #302b28;
          font-size: 17px;
          font-weight: 800;
        }

        .pd-focus-copy strong {
          display: block;
          color: #302b28;
          font-size: 13px;
          font-weight: 800;
        }

        .pd-focus-copy p {
          color: #999087;
          font-size: 10px;
          line-height: 1.6;
          margin-top: 5px;
        }

        .pd-focus-footer {
          display: flex;
          justify-content: space-between;
          border-top: 1px solid #f0ebe6;
          padding-top: 12px;
          font-size: 10px;
          color: #91877f;
        }

        .pd-focus-footer strong {
          color: #a74732;
        }

        /* Statistics */

        .pd-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 19px;
        }

        .pd-stat {
          padding: 18px 19px;
          background: #fff;
          border: 1px solid #eee7df;
          border-radius: 15px;
          box-shadow: 0 3px 13px rgba(60,40,25,.025);
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .pd-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 9px 20px rgba(60,40,25,.06);
        }

        .pd-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 15px;
        }

        .pd-stat-label {
          color: #8e837b;
          font-size: 11px;
          font-weight: 700;
        }

        .pd-stat-icon {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          border-radius: 10px;
          flex-shrink: 0;
        }

        .pd-stat-icon.terracotta {
          color: #a74732;
          background: #f9eae5;
        }

        .pd-stat-icon.green {
          color: #39845c;
          background: #e8f4ec;
        }

        .pd-stat-icon.orange {
          color: #c16b35;
          background: #fbefe5;
        }

        .pd-stat-icon.purple {
          color: #8061ad;
          background: #f0eafa;
        }

        .pd-stat-icon.blue {
          color: #3974b8;
          background: #e9f0fa;
        }

        .pd-stat-value {
          color: #302b28;
          font-size: clamp(19px, 2vw, 24px);
          font-weight: 800;
          letter-spacing: -.7px;
          overflow-wrap: anywhere;
        }

        .pd-stat-detail {
          margin-top: 5px;
          color: #a19891;
          font-size: 10px;
        }

        /* Content panels */

        .pd-content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr);
          gap: 17px;
          margin-bottom: 17px;
        }

        .pd-panel {
          min-width: 0;
          padding: 21px;
          background: #fff;
          border: 1px solid #eee7df;
          border-radius: 16px;
          box-shadow: 0 3px 13px rgba(60,40,25,.025);
        }

        .pd-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 15px;
        }

        .pd-panel-heading {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .pd-panel-icon {
          display: grid;
          place-items: center;
          width: 33px;
          height: 33px;
          border-radius: 10px;
          background: #f9eee9;
          color: #a74732;
        }

        .pd-panel-heading strong {
          display: block;
          font-size: 13px;
          color: #302b28;
          font-weight: 800;
        }

        .pd-panel-heading span {
          display: block;
          margin-top: 3px;
          color: #a19891;
          font-size: 10px;
        }

        .pd-panel-count {
          color: #9a9088;
          font-size: 10px;
          font-weight: 700;
        }

        .pd-row {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          padding: 12px 0;
          border-bottom: 1px solid #f2ede8;
        }

        .pd-row:last-child {
          border-bottom: 0;
        }

        .pd-row-icon {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          flex-shrink: 0;
          border-radius: 10px;
          background: #f9eee9;
          color: #a74732;
        }

        .pd-row-main {
          flex: 1;
          min-width: 0;
        }

        .pd-row-main strong {
          display: block;
          color: #3a332f;
          font-size: 11px;
          font-weight: 800;
          overflow-wrap: anywhere;
        }

        .pd-row-main p {
          margin-top: 4px;
          color: #9a9088;
          font-size: 10px;
        }

        .pd-status {
          flex-shrink: 0;
          padding: 5px 8px;
          border-radius: 20px;
          background: #f5f1ed;
          color: #776c64;
          font-size: 9px;
          font-weight: 800;
        }

        .pd-status.done {
          background: #e8f4ec;
          color: #39845c;
        }

        .pd-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 125px;
          color: #a19891;
          font-size: 11px;
          text-align: center;
        }

        .pd-empty svg {
          color: #c4a69a;
        }

        .pd-event-date {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 43px;
          height: 47px;
          flex-shrink: 0;
          border-radius: 10px;
          background: #f9eee9;
          color: #a74732;
        }

        .pd-event-date strong {
          font-size: 16px;
          line-height: 1.2;
        }

        .pd-event-date span {
          font-size: 9px;
          font-weight: 800;
          text-transform: uppercase;
        }

        /* Bottom panels */

        .pd-bottom-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
        }

        .pd-finance-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 0;
          border-bottom: 1px solid #f2ede8;
        }

        .pd-finance-item:last-child {
          border-bottom: 0;
        }

        .pd-finance-icon {
          display: grid;
          place-items: center;
          width: 35px;
          height: 35px;
          border-radius: 10px;
          flex-shrink: 0;
        }

        .pd-finance-info {
          flex: 1;
          min-width: 0;
        }

        .pd-finance-info strong {
          display: block;
          color: #3a332f;
          font-size: 11px;
          font-weight: 800;
        }

        .pd-finance-info span {
          display: block;
          color: #9a9088;
          font-size: 10px;
          margin-top: 4px;
        }

        .pd-finance-value {
          color: #302b28;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
        }

        .pd-goal {
          padding: 13px 0;
          border-bottom: 1px solid #f2ede8;
        }

        .pd-goal:last-child {
          border-bottom: 0;
        }

        .pd-goal-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 9px;
        }

        .pd-goal-top strong {
          color: #3a332f;
          font-size: 11px;
          font-weight: 800;
          overflow-wrap: anywhere;
        }

        .pd-goal-top span {
          color: #a74732;
          font-size: 10px;
          font-weight: 800;
        }

        .pd-progress {
          width: 100%;
          height: 7px;
          border-radius: 20px;
          overflow: hidden;
          background: #f1ece7;
        }

        .pd-progress-fill {
          height: 100%;
          border-radius: 20px;
          background: linear-gradient(90deg, #a74732, #d28b70);
          transition: width .3s ease;
        }

        @media (max-width: 1100px) {
          .pd-overview {
            grid-template-columns: 1fr;
          }

          .pd-focus {
            min-height: 180px;
          }

          .pd-focus-center {
            margin: 12px 0;
          }
        }

        @media (max-width: 800px) {
          .pd-content-grid,
          .pd-bottom-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 650px) {
          .pd-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .pd-header {
            align-items: flex-start;
          }

          .pd-header-right {
            width: 100%;
            justify-content: space-between;
          }

          .pd-date {
            flex: 1;
          }
        }

        @media (max-width: 420px) {
          .pd-stats {
            grid-template-columns: 1fr;
          }

          .pd-balance {
            padding: 21px;
          }

          .pd-balance-bottom {
            gap: 20px;
          }

          .pd-panel {
            padding: 16px;
          }

          .pd-stat {
            padding: 16px;
          }
        }

        /* Dark theme support */
        html[data-theme="dark"] .premium-dashboard {
          color: var(--ls-text, #f3f4f6);
        }

        html[data-theme="dark"] .premium-dashboard .pd-header h1,
        html[data-theme="dark"] .premium-dashboard .pd-focus-title strong,
        html[data-theme="dark"] .premium-dashboard .pd-focus-copy strong,
        html[data-theme="dark"] .premium-dashboard .pd-ring-value,
        html[data-theme="dark"] .premium-dashboard .pd-stat-value,
        html[data-theme="dark"] .premium-dashboard .pd-panel-heading strong,
        html[data-theme="dark"] .premium-dashboard .pd-row-main strong,
        html[data-theme="dark"] .premium-dashboard .pd-finance-info strong,
        html[data-theme="dark"] .premium-dashboard .pd-finance-value,
        html[data-theme="dark"] .premium-dashboard .pd-goal-top strong {
          color: var(--ls-text, #f3f4f6) !important;
        }

        html[data-theme="dark"] .premium-dashboard .pd-focus,
        html[data-theme="dark"] .premium-dashboard .pd-stat,
        html[data-theme="dark"] .premium-dashboard .pd-panel,
        html[data-theme="dark"] .premium-dashboard .pd-date,
        html[data-theme="dark"] .premium-dashboard .pd-refresh {
          background: var(--ls-card, #1f2937);
          border-color: var(--ls-border, #374151);
          color: var(--ls-text, #f3f4f6);
        }

        html[data-theme="dark"] .premium-dashboard .pd-ring-track,
        html[data-theme="dark"] .premium-dashboard .pd-progress {
          stroke: #374151;
          background: #374151;
        }

        html[data-theme="dark"] .premium-dashboard .pd-focus-footer,
        html[data-theme="dark"] .premium-dashboard .pd-row,
        html[data-theme="dark"] .premium-dashboard .pd-finance-item,
        html[data-theme="dark"] .premium-dashboard .pd-goal {
          border-color: var(--ls-border, #374151);
        }

        html[data-theme="dark"] .premium-dashboard .pd-row-main p,
        html[data-theme="dark"] .premium-dashboard .pd-stat-detail,
        html[data-theme="dark"] .premium-dashboard .pd-panel-heading span,
        html[data-theme="dark"] .premium-dashboard .pd-focus-copy p {
          color: var(--ls-muted, #9ca3af);
        }
      `}</style>

      {/* Header */}
      <header className="pd-header">
        <div>
          <div className="pd-eyebrow">YOUR PERSONAL SPACE</div>
          <h1>Welcome back, {firstName}!</h1>
          <p>Make today count. Everything you need, all in sync.</p>
        </div>

        <div className="pd-header-right">
          <div className="pd-date">
            <CalendarDays size={15} />
            {dateLabel}
          </div>

          <button
            className="pd-refresh"
            onClick={() => fetchDashboard(true)}
            disabled={loading || refreshing}
          >
            <RefreshCw
              size={14}
              className={refreshing ? 'animate-spin' : ''}
            />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </header>

      {error && <div className="pd-error">{error}</div>}

      {/* Balance and focus */}
      <section className="pd-overview">
        <div className="pd-balance">
          <div className="pd-balance-top">
            <div className="pd-balance-label">Available balance</div>
            <div className="pd-balance-icon">
              <Wallet size={20} />
            </div>
          </div>

          <div className="pd-balance-value">
            {loading ? '...' : money(balance)}
          </div>

          <div className="pd-balance-note">
            Your recorded income minus expenses
          </div>

          <div className="pd-balance-divider" />

          <div className="pd-balance-bottom">
            <div className="pd-balance-mini">
              <span>Income</span>
              <strong>{loading ? '...' : money(income)}</strong>
            </div>

            <div className="pd-balance-mini">
              <span>Expenses</span>
              <strong>{loading ? '...' : money(expenses)}</strong>
            </div>

            <div className="pd-balance-mini">
              <span>Pending bills</span>
              <strong>{loading ? '...' : money(pendingBillAmount)}</strong>
            </div>
          </div>
        </div>

        <div className="pd-focus">
          <div className="pd-focus-title">
            <strong>Your productivity</strong>
            <span className="pd-focus-tag">TASKS</span>
          </div>

          <div className="pd-focus-center">
            <div className="pd-ring">
              <svg viewBox="0 0 100 100">
                <circle className="pd-ring-track" cx="50" cy="50" r="41" />
                <circle
                  className="pd-ring-progress"
                  cx="50"
                  cy="50"
                  r="41"
                  strokeDasharray={257.6}
                  strokeDashoffset={257.6 - (257.6 * taskProgress) / 100}
                />
              </svg>
              <div className="pd-ring-value">{taskProgress}%</div>
            </div>

            <div className="pd-focus-copy">
              <strong>
                {loading ? 'Loading...' : `${completedTasks} of ${totalTasks} completed`}
              </strong>
              <p>
                {remainingTasks === 0 && totalTasks > 0
                  ? 'Amazing work! You completed all your tasks.'
                  : 'Keep going. Every completed task brings you closer.'}
              </p>
            </div>
          </div>

          <div className="pd-focus-footer">
            <span>Remaining tasks</span>
            <strong>{loading ? '...' : remainingTasks}</strong>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="pd-stats">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div className="pd-stat" key={stat.label}>
              <div className="pd-stat-top">
                <span className="pd-stat-label">{stat.label}</span>
                <div className={`pd-stat-icon ${stat.color}`}>
                  <Icon size={17} />
                </div>
              </div>

              <div className="pd-stat-value">
                {loading ? '...' : stat.value}
              </div>

              <div className="pd-stat-detail">{stat.detail}</div>
            </div>
          )
        })}
      </section>

      {/* Tasks and events */}
      <section className="pd-content-grid">
        <div className="pd-panel">
          <div className="pd-panel-head">
            <div className="pd-panel-heading">
              <div className="pd-panel-icon">
                <ClipboardList size={17} />
              </div>
              <div>
                <strong>Today's tasks</strong>
                <span>Stay focused on what matters</span>
              </div>
            </div>

            <span className="pd-panel-count">
              {completedTasks} completed
            </span>
          </div>

          {loading ? (
            <div className="pd-empty">Loading tasks...</div>
          ) : todayTasks.length === 0 ? (
            <div className="pd-empty">
              <ClipboardList size={25} />
              No tasks due today.
            </div>
          ) : (
            todayTasks.map((task) => (
              <div className="pd-row" key={task._id}>
                <div className="pd-row-icon">
                  {task.status === 'Completed'
                    ? <CheckCircle2 size={18} />
                    : <Circle size={18} />}
                </div>

                <div className="pd-row-main">
                  <strong>{task.title}</strong>
                  <p>
                    {task.category || 'Other'} · {task.priority || 'Medium'} priority
                  </p>
                </div>

                <span className={`pd-status ${task.status === 'Completed' ? 'done' : ''}`}>
                  {task.status}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="pd-panel">
          <div className="pd-panel-head">
            <div className="pd-panel-heading">
              <div className="pd-panel-icon">
                <CalendarDays size={17} />
              </div>
              <div>
                <strong>Upcoming events</strong>
                <span>What's coming up next</span>
              </div>
            </div>

            <span className="pd-panel-count">
              {upcomingEvents.length} upcoming
            </span>
          </div>

          {loading ? (
            <div className="pd-empty">Loading events...</div>
          ) : upcomingEvents.length === 0 ? (
            <div className="pd-empty">
              <CalendarDays size={25} />
              No upcoming events scheduled.
            </div>
          ) : (
            upcomingEvents.map((event) => (
              <div className="pd-row" key={event._id}>
                <div className="pd-event-date">
                  <strong>{new Date(event.startDate).getDate()}</strong>
                  <span>
                    {new Date(event.startDate).toLocaleDateString('en-IN', {
                      month: 'short',
                    })}
                  </span>
                </div>

                <div className="pd-row-main">
                  <strong>{event.title}</strong>
                  <p>
                    {event.allDay
                      ? 'All day'
                      : formatTime(event.startDate)}
                  </p>
                </div>

                <Clock3 size={15} color="#A74732" />
              </div>
            ))
          )}
        </div>
      </section>

      {/* Finance and goals */}
      <section className="pd-bottom-grid">
        <div className="pd-panel">
          <div className="pd-panel-head">
            <div className="pd-panel-heading">
              <div className="pd-panel-icon">
                <CircleDollarSign size={17} />
              </div>
              <div>
                <strong>Financial summary</strong>
                <span>A quick look at your money</span>
              </div>
            </div>
          </div>

          <div className="pd-finance-item">
            <div className="pd-finance-icon" style={{
              background: '#e8f4ec',
              color: '#39845c',
            }}>
              <ArrowUpRight size={17} />
            </div>

            <div className="pd-finance-info">
              <strong>Total income</strong>
              <span>Money received</span>
            </div>

            <div className="pd-finance-value" style={{ color: '#39845c' }}>
              {money(income)}
            </div>
          </div>

          <div className="pd-finance-item">
            <div className="pd-finance-icon" style={{
              background: '#fbefe5',
              color: '#c16b35',
            }}>
              <ArrowDownRight size={17} />
            </div>

            <div className="pd-finance-info">
              <strong>Total expenses</strong>
              <span>Money spent</span>
            </div>

            <div className="pd-finance-value" style={{ color: '#c16b35' }}>
              {money(expenses)}
            </div>
          </div>

          <div className="pd-finance-item">
            <div className="pd-finance-icon" style={{
              background: '#f0eafa',
              color: '#8061ad',
            }}>
              <Receipt size={17} />
            </div>

            <div className="pd-finance-info">
              <strong>Unpaid bills</strong>
              <span>{pendingBills.length} pending bills</span>
            </div>

            <div className="pd-finance-value">
              {money(pendingBillAmount)}
            </div>
          </div>

          <div className="pd-finance-item">
            <div className="pd-finance-icon" style={{
              background: '#e9f0fa',
              color: '#3974b8',
            }}>
              <CreditCard size={17} />
            </div>

            <div className="pd-finance-info">
              <strong>Subscription spending</strong>
              <span>Estimated monthly total</span>
            </div>

            <div className="pd-finance-value">
              {money(monthlySubscriptionSpend)}
            </div>
          </div>
        </div>

        <div className="pd-panel">
          <div className="pd-panel-head">
            <div className="pd-panel-heading">
              <div className="pd-panel-icon">
                <Target size={17} />
              </div>
              <div>
                <strong>Your goals</strong>
                <span>Progress towards your targets</span>
              </div>
            </div>

            <span className="pd-panel-count">
              {completedGoals} completed
            </span>
          </div>

          {loading ? (
            <div className="pd-empty">Loading goals...</div>
          ) : activeGoals.length === 0 ? (
            <div className="pd-empty">
              <Target size={25} />
              No active goals. Start by creating one!
            </div>
          ) : (
            activeGoals.map((goal) => {
              const progress = Math.min(
                100,
                Math.max(0, Number(goal.progress || 0))
              )

              return (
                <div className="pd-goal" key={goal._id}>
                  <div className="pd-goal-top">
                    <strong>{goal.title || goal.name || goal.goal}</strong>
                    <span>{progress}%</span>
                  </div>

                  <div className="pd-progress">
                    <div
                      className="pd-progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>
    </div>
  )
}

export default Dashboard
