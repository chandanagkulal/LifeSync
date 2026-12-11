
import { useEffect, useState } from 'react'
import {
  ClipboardList,
  Wallet,
  Receipt,
  CreditCard,
  Target,
  CalendarDays,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  CheckCircle2,
  Circle,
} from 'lucide-react'
import { API_URL as SERVER_URL } from '../services/api'

const BASE_URL = `${SERVER_URL}/api`

const currency = (amount = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)

const dateKey = (value) => {
  const date = new Date(value)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const getArray = (data, key) => {
  if (Array.isArray(data?.[key])) return data[key]
  if (Array.isArray(data)) return data
  return []
}

const Dashboard = () => {
  const [data, setData] = useState({
    tasks: [],
    expenses: [],
    bills: [],
    subscriptions: [],
    goals: [],
    events: [],
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboard = async () => {
    const token = localStorage.getItem('lifesyncToken')

    if (!token) {
      setError('Please log in again to view your dashboard.')
      setLoading(false)
      return
    }

    const endpoints = [
      { key: 'tasks', url: `${BASE_URL}/tasks` },
      { key: 'expenses', url: `${BASE_URL}/expenses` },
      { key: 'bills', url: `${BASE_URL}/bills` },
      { key: 'subscriptions', url: `${BASE_URL}/subscriptions` },
      { key: 'goals', url: `${BASE_URL}/goals` },
      { key: 'events', url: `${BASE_URL}/calendar` },
    ]

    try {
      setLoading(true)
      setError('')

      const results = await Promise.all(
        endpoints.map(async ({ key, url }) => {
          const response = await fetch(url, {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          })

          const result = await response.json()

          if (!response.ok) {
            throw new Error(result.message || `Unable to load ${key}`)
          }

          return [key, result]
        })
      )

      const updatedData = {}

      results.forEach(([key, result]) => {
        const responseKeys = {
          tasks: 'tasks',
          expenses: 'transactions',
          bills: 'bills',
          subscriptions: 'subscriptions',
          goals: 'goals',
          events: 'events',
        }

        updatedData[key] = getArray(result, responseKeys[key])
      })

      setData(updatedData)
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [])

  const today = dateKey(new Date())

  const totalTasks = data.tasks.length

  const completedTasks = data.tasks.filter(
    (task) => task.status === 'Completed'
  ).length

  const pendingTasks = data.tasks.filter(
    (task) => task.status !== 'Completed'
  ).length

  const todayTasks = data.tasks
    .filter(
      (task) =>
        task.dueDate && dateKey(task.dueDate) === today
    )
    .slice(0, 5)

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
    (subscription) => subscription.status === 'Active'
  )

  const monthlySubscriptionSpend = activeSubscriptions.reduce(
    (sum, subscription) => {
      const amount = Number(subscription.amount || 0)

      if (subscription.billingCycle === 'Weekly') {
        return sum + (amount * 52) / 12
      }

      if (subscription.billingCycle === 'Yearly') {
        return sum + amount / 12
      }

      return sum + amount
    },
    0
  )

  const upcomingEvents = data.events
    .filter((event) => new Date(event.startDate) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort(
      (a, b) => new Date(a.startDate) - new Date(b.startDate)
    )
    .slice(0, 5)

  const activeGoals = data.goals.filter(
    (goal) => goal.status !== 'Completed'
  )

  const completedGoals = data.goals.filter(
    (goal) => goal.status === 'Completed'
  ).length

  const averageGoalProgress = data.goals.length
    ? Math.round(
        data.goals.reduce(
          (sum, goal) => sum + Number(goal.progress || 0),
          0
        ) / data.goals.length
      )
    : 0

  const cards = [
    {
      title: 'Total Tasks',
      value: totalTasks,
      description: `${pendingTasks} remaining`,
      icon: ClipboardList,
      color: '#9f402d',
      background: '#f9eae5',
    },
    {
      title: 'Total Income',
      value: currency(income),
      description: 'Recorded income',
      icon: ArrowUpRight,
      color: '#39845c',
      background: '#e7f3eb',
    },
    {
      title: 'Total Expenses',
      value: currency(expenses),
      description: 'Recorded expenses',
      icon: ArrowDownRight,
      color: '#c16b35',
      background: '#fbefe5',
    },
    {
      title: 'Pending Bills',
      value: currency(pendingBillAmount),
      description: `${pendingBills.length} unpaid bills`,
      icon: Receipt,
      color: '#8061ad',
      background: '#f0eafa',
    },
    {
      title: 'Active Subscriptions',
      value: activeSubscriptions.length,
      description: `${currency(monthlySubscriptionSpend)} / month`,
      icon: CreditCard,
      color: '#3974b8',
      background: '#e9f0fa',
    },
    {
      title: 'Goal Progress',
      value: `${averageGoalProgress}%`,
      description: `${completedGoals} goals completed`,
      icon: Target,
      color: '#39845c',
      background: '#e7f3eb',
    },
  ]

  const formatDate = (value) =>
    new Date(value).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    })

  const formatTime = (value) =>
    new Date(value).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    })

  return (
    <div className="dashboard-page">
      <style>{`
        .dashboard-page {
          min-height: 100vh;
          padding: 30px;
          background: #fcf9f5;
          color: #302b28;
          font-family: Manrope, sans-serif;
        }
        .dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 28px;
          flex-wrap: wrap;
        }
        .dashboard-header h1 {
          font-size: 27px;
          font-weight: 800;
          margin: 0 0 7px;
        }
        .dashboard-muted {
          color: #91877f;
          font-size: 12px;
        }
        .dashboard-refresh {
          display: flex;
          align-items: center;
          gap: 8px;
          background: white;
          border: 1px solid #eee7df;
          padding: 10px 14px;
          border-radius: 9px;
          color: #514943;
          cursor: pointer;
          font-weight: 700;
        }
        .dashboard-refresh:hover { background: #fff3ed; }
        .dashboard-cards {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 23px;
        }
        .dashboard-card {
          background: white;
          border: 1px solid #eee7df;
          border-radius: 13px;
          padding: 19px;
          box-shadow: 0 3px 12px rgba(60,40,25,.025);
        }
        .dashboard-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 18px;
        }
        .dashboard-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: grid;
          place-items: center;
        }
        .dashboard-card h3 {
          margin: 0 0 7px;
          color: #837970;
          font-size: 12px;
          font-weight: 700;
        }
        .dashboard-card-value {
          font-size: 24px;
          font-weight: 800;
          overflow-wrap: anywhere;
        }
        .dashboard-card-description {
          color: #9a9088;
          font-size: 11px;
          margin-top: 6px;
        }
        .dashboard-lower {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        .dashboard-panel {
          background: white;
          border: 1px solid #eee7df;
          border-radius: 14px;
          padding: 21px;
          box-shadow: 0 3px 12px rgba(60,40,25,.025);
          min-width: 0;
        }
        .dashboard-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 17px;
        }
        .dashboard-panel-header h2 {
          font-size: 16px;
          margin: 0;
          font-weight: 800;
        }
        .dashboard-panel-header span {
          font-size: 11px;
          color: #9a9088;
        }
        .dashboard-list-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 0;
          border-bottom: 1px solid #f1ece7;
        }
        .dashboard-list-item:last-child { border-bottom: 0; }
        .dashboard-list-icon {
          width: 35px;
          height: 35px;
          border-radius: 9px;
          display: grid;
          place-items: center;
          background: #f8eee9;
          color: #9f402d;
          flex-shrink: 0;
        }
        .dashboard-list-content {
          flex: 1;
          min-width: 0;
        }
        .dashboard-list-content strong {
          display: block;
          font-size: 12px;
          overflow-wrap: anywhere;
        }
        .dashboard-list-content p {
          color: #958b83;
          font-size: 11px;
          margin: 5px 0 0;
        }
        .dashboard-empty {
          padding: 30px 10px;
          text-align: center;
          color: #9a9088;
          font-size: 12px;
        }
        .dashboard-progress {
          height: 7px;
          background: #f1ece7;
          border-radius: 10px;
          overflow: hidden;
          margin-top: 10px;
        }
        .dashboard-progress span {
          height: 100%;
          display: block;
          background: #9f402d;
          border-radius: 10px;
        }
        .dashboard-error {
          padding: 12px;
          background: #fff0ed;
          color: #a33c2b;
          border-radius: 8px;
          font-size: 12px;
          margin-bottom: 18px;
        }
        .dashboard-balance {
          background: white;
          border: 1px solid #eee7df;
          border-radius: 13px;
          padding: 20px;
          margin-bottom: 23px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          flex-wrap: wrap;
        }
        .dashboard-balance strong {
          display: block;
          font-size: 23px;
          margin-top: 5px;
        }
        .dashboard-balance-label {
          color: #8d827a;
          font-size: 12px;
        }
        @media(max-width: 1000px) {
          .dashboard-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media(max-width: 700px) {
          .dashboard-page { padding: 17px; }
          .dashboard-lower { grid-template-columns: 1fr; }
        }
        @media(max-width: 450px) {
          .dashboard-cards { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="dashboard-header">
        <div>
          <h1>Welcome to LifeSync</h1>
          <div className="dashboard-muted">
            Here's an overview of your personal life.
          </div>
        </div>

        <button
          className="dashboard-refresh"
          onClick={fetchDashboard}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && <div className="dashboard-error">{error}</div>}

      <div className="dashboard-balance">
        <div>
          <div className="dashboard-balance-label">
            Your Available Balance
          </div>
          <strong>{currency(balance)}</strong>
          <div className="dashboard-muted">
            Income minus recorded expenses
          </div>
        </div>

        <div className="dashboard-icon" style={{
          background: '#e7f3eb',
          color: '#39845c',
          width: 48,
          height: 48,
        }}>
          <Wallet size={23} />
        </div>
      </div>

      <div className="dashboard-cards">
        {cards.map((card) => {
          const Icon = card.icon

          return (
            <div className="dashboard-card" key={card.title}>
              <div className="dashboard-card-top">
                <div className="dashboard-muted">{card.title}</div>
                <div
                  className="dashboard-icon"
                  style={{
                    background: card.background,
                    color: card.color,
                  }}
                >
                  <Icon size={20} />
                </div>
              </div>

              <div className="dashboard-card-value">
                {loading ? '...' : card.value}
              </div>

              <div className="dashboard-card-description">
                {card.description}
              </div>
            </div>
          )
        })}
      </div>

      <div className="dashboard-lower">
        <section className="dashboard-panel">
          <div className="dashboard-panel-header">
            <h2>Today's Tasks</h2>
            <span>{completedTasks} completed overall</span>
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading tasks...</div>
          ) : todayTasks.length === 0 ? (
            <div className="dashboard-empty">
              <ClipboardList size={30} />
              <p>No tasks due today.</p>
            </div>
          ) : (
            todayTasks.map((task) => (
              <div className="dashboard-list-item" key={task._id}>
                <div className="dashboard-list-icon">
                  {task.status === 'Completed'
                    ? <CheckCircle2 size={17} />
                    : <Circle size={17} />}
                </div>

                <div className="dashboard-list-content">
                  <strong>{task.title}</strong>
                  <p>
                    {task.category || 'Other'} · {task.priority || 'Medium'}
                  </p>
                </div>

                <span className="dashboard-muted">
                  {task.status}
                </span>
              </div>
            ))
          )}

          {!loading && totalTasks > 0 && (
            <div style={{ marginTop: 18 }}>
              <div className="dashboard-panel-header">
                <span>Overall task completion</span>
                <strong style={{ fontSize: 12 }}>
                  {Math.round((completedTasks / totalTasks) * 100)}%
                </strong>
              </div>
              <div className="dashboard-progress">
                <span
                  style={{
                    width: `${(completedTasks / totalTasks) * 100}%`,
                  }}
                />
              </div>
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel-header">
            <h2>Upcoming Events</h2>
            <CalendarDays size={19} color="#9f402d" />
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading events...</div>
          ) : upcomingEvents.length === 0 ? (
            <div className="dashboard-empty">
              <CalendarDays size={30} />
              <p>No upcoming events scheduled.</p>
            </div>
          ) : (
            upcomingEvents.map((event) => (
              <div className="dashboard-list-item" key={event._id}>
                <div className="dashboard-list-icon">
                  <CalendarDays size={17} />
                </div>

                <div className="dashboard-list-content">
                  <strong>{event.title}</strong>
                  <p>
                    {formatDate(event.startDate)}
                    {event.allDay ? ' · All day' : ` · ${formatTime(event.startDate)}`}
                  </p>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel-header">
            <h2>Financial Overview</h2>
            <Wallet size={19} color="#39845c" />
          </div>

          <div className="dashboard-list-item">
            <div className="dashboard-list-icon" style={{
              background: '#e7f3eb',
              color: '#39845c',
            }}>
              <ArrowUpRight size={18} />
            </div>
            <div className="dashboard-list-content">
              <strong>Income</strong>
              <p>All recorded income</p>
            </div>
            <strong style={{ color: '#39845c' }}>{currency(income)}</strong>
          </div>

          <div className="dashboard-list-item">
            <div className="dashboard-list-icon">
              <ArrowDownRight size={18} />
            </div>
            <div className="dashboard-list-content">
              <strong>Expenses</strong>
              <p>All recorded expenses</p>
            </div>
            <strong style={{ color: '#c16b35' }}>{currency(expenses)}</strong>
          </div>

          <div className="dashboard-list-item">
            <div className="dashboard-list-icon" style={{
              background: '#f0eafa',
              color: '#8061ad',
            }}>
              <Receipt size={18} />
            </div>
            <div className="dashboard-list-content">
              <strong>Pending Bills</strong>
              <p>{pendingBills.length} bills unpaid</p>
            </div>
            <strong>{currency(pendingBillAmount)}</strong>
          </div>
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel-header">
            <h2>Goals Overview</h2>
            <Target size={19} color="#39845c" />
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading goals...</div>
          ) : activeGoals.length === 0 ? (
            <div className="dashboard-empty">
              <Target size={30} />
              <p>No active goals at the moment.</p>
            </div>
          ) : (
            activeGoals.slice(0, 5).map((goal) => (
              <div className="dashboard-list-item" key={goal._id}>
                <div className="dashboard-list-content">
                  <strong>{goal.title || goal.name || goal.goal}</strong>
                  <div className="dashboard-progress">
                    <span
                      style={{
                        width: `${Math.min(100, Math.max(0, Number(goal.progress || 0)))}%`,
                      }}
                    />
                  </div>
                </div>
                <strong style={{ fontSize: 12 }}>
                  {Number(goal.progress || 0)}%
                </strong>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  )
}

export default Dashboard
