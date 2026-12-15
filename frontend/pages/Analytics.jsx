
import { useCallback, useEffect, useState } from 'react'
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Target,
  CheckCircle,
  Receipt,
  CreditCard,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'
import { API_URL as SERVER_URL, FINANCE_UPDATED_EVENT } from '../services/api'

const API_URL = `${SERVER_URL}/api/analytics`

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0)

async function analyticsRequest() {
  const token = localStorage.getItem('lifesyncToken')

  if (!token) {
    throw new Error('Please log in again. Authentication token not found.')
  }

  const response = await fetch(API_URL, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Unable to load analytics')
  }

  return data
}

export default function Analytics() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await analyticsRequest()
      setAnalytics(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAnalytics()
    window.addEventListener(FINANCE_UPDATED_EVENT, fetchAnalytics)
    return () => window.removeEventListener(FINANCE_UPDATED_EVENT, fetchAnalytics)
  }, [fetchAnalytics])

  const styles = {
    page: {
      padding: '0',
      background: '#fcf9f5',
      minHeight: '100vh',
      maxWidth: '1500px',
      margin: '0 auto',
      color: '#342b27',
      fontFamily: 'Manrope, sans-serif',
      boxSizing: 'border-box',
    },

    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '15px',
      marginBottom: '25px',
    },

    heading: {
      margin: 0,
      fontSize: '27px',
      fontWeight: 800,
      letterSpacing: '-0.5px',
    },

    subtitle: {
      color: '#82766f',
      margin: '7px 0 0',
      fontSize: '13px',
    },

    refreshButton: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '11px 15px',
      background: 'var(--ls-accent)',
      color: '#fff',
      border: 'none',
      borderRadius: '9px',
      cursor: 'pointer',
      fontWeight: 700,
      fontSize: '12px',
    },

    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
      gap: '16px',
      marginBottom: '20px',
    },

    card: {
      background: '#fff',
      border: '1px solid #eee7df',
      borderRadius: '14px',
      padding: '20px',
      minWidth: 0,
      boxShadow: '0 3px 12px rgba(65, 42, 30, 0.025)',
    },

    cardTitle: {
      fontSize: '14px',
      fontWeight: 800,
      margin: '0 0 18px',
    },

    metricLabel: {
      color: '#82766f',
      fontSize: '12px',
      margin: 0,
    },

    metricValue: {
      fontSize: '23px',
      fontWeight: 800,
      margin: '9px 0 5px',
      overflowWrap: 'anywhere',
    },

    metricDescription: {
      color: '#93867e',
      fontSize: '11px',
      margin: 0,
    },

    sectionGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))',
      gap: '20px',
      marginBottom: '20px',
    },

    barRow: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      marginBottom: '17px',
    },

    barLabel: {
      width: '55px',
      fontSize: '11px',
      color: '#82766f',
      flexShrink: 0,
    },

    barTrack: {
      flex: 1,
      height: '10px',
      background: '#f1ece7',
      borderRadius: '20px',
      overflow: 'hidden',
    },

    barValue: {
      width: '75px',
      textAlign: 'right',
      fontSize: '11px',
      fontWeight: 700,
      flexShrink: 0,
    },

    progressTrack: {
      width: '100%',
      height: '9px',
      background: '#f0e9e3',
      borderRadius: '20px',
      overflow: 'hidden',
      marginTop: '10px',
    },

    summaryRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '10px',
      padding: '13px 0',
      borderBottom: '1px solid #f1ece7',
      fontSize: '12px',
    },

    error: {
      background: '#fff0ed',
      color: '#a52f20',
      border: '1px solid #f2c5bb',
      borderRadius: '9px',
      padding: '13px',
      marginBottom: '20px',
      fontSize: '13px',
    },

    empty: {
      textAlign: 'center',
      color: '#93867e',
      fontSize: '12px',
      padding: '25px 10px',
    },
  }

  if (loading && !analytics) {
    return (
      <div style={styles.page}>
        <h1 style={styles.heading}>Analytics</h1>
        <p style={styles.subtitle}>Loading your LifeSync reports...</p>
      </div>
    )
  }

  if (!analytics && error) {
    return (
      <div style={styles.page}>
        <h1 style={styles.heading}>Analytics</h1>

        <div style={{ ...styles.error, marginTop: '20px' }}>
          <AlertCircle
            size={16}
            style={{ verticalAlign: 'middle', marginRight: 7 }}
          />
          {error}
        </div>

        <button style={styles.refreshButton} onClick={fetchAnalytics}>
          <RefreshCw size={15} />
          Try Again
        </button>
      </div>
    )
  }

  if (!analytics) return null

  const { tasks, finances, bills, subscriptions, goals } = analytics

  const maxMonthlyAmount = Math.max(
    1,
    ...finances.monthlyTrend.flatMap((item) => [
      item.income,
      item.expenses,
    ])
  )

  const maxCategoryAmount = Math.max(
    1,
    ...finances.expenseCategories.map((item) => item.amount)
  )

  const maxMonthlySavings = Math.max(1, ...finances.monthlyTrend.map((item) => Math.abs(item.savings || 0)))
  const pieColors = ['#9f402d', '#3d8b65', '#3e78b5', '#c7832b', '#8061ad', '#c34e42', '#4f8791', '#8a7769']
  let pieCursor = 0
  const expensePieGradient = finances.expenseCategories.length
    ? `conic-gradient(${finances.expenseCategories.map((item, index) => {
      const start = pieCursor
      pieCursor += (Number(item.amount) / Math.max(1, finances.expenseCategories.reduce((sum, category) => sum + Number(category.amount || 0), 0))) * 100
      return `${pieColors[index % pieColors.length]} ${start}% ${pieCursor}%`
    }).join(', ')})`
    : 'conic-gradient(#eee7df 0% 100%)'

  const taskItems = [
    {
      label: 'Completed',
      value: tasks.completed,
      color: '#39834d',
    },
    {
      label: 'In Progress',
      value: tasks.inProgress,
      color: '#b47a1b',
    },
    {
      label: 'Pending',
      value: tasks.pending,
      color: 'var(--ls-accent)',
    },
  ]

  const financeCards = [
    {
      label: 'Total Income',
      value: formatCurrency(finances.totalIncome),
      description: 'All recorded income',
      icon: <TrendingUp size={20} color="#39834d" />,
    },
    {
      label: 'Total Expenses',
      value: formatCurrency(finances.totalExpenses),
      description: 'All recorded expenses',
      icon: <TrendingDown size={20} color="#b33b30" />,
    },
    {
      label: 'Available Balance',
      value: formatCurrency(finances.balance),
      description: 'Income minus expenses',
      icon: <Wallet size={20} color="var(--ls-accent)" />,
    },
    { label: 'Monthly Income', value: formatCurrency(finances.monthlyIncome), description: 'Income recorded this month', icon: <TrendingUp size={20} color="#39834d" /> },
    { label: 'Monthly Expenses', value: formatCurrency(finances.monthlyExpenses), description: 'Expenses recorded this month', icon: <TrendingDown size={20} color="#b33b30" /> },
    { label: 'Monthly Savings', value: formatCurrency(finances.monthlySavings), description: 'Monthly income minus expenses', icon: <Wallet size={20} color="var(--ls-accent)" /> },
    { label: 'Savings Percentage', value: `${Number(finances.savingsPercentage || 0).toFixed(1)}%`, description: 'Savings as a share of income', icon: <TrendingUp size={20} color="#39834d" /> },
  ]

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>Analytics</h1>
          <p style={styles.subtitle}>
            Understand your activities, finances and personal progress.
          </p>
        </div>

      </div>

      {error && (
        <div style={styles.error}>
          <AlertCircle
            size={15}
            style={{ verticalAlign: 'middle', marginRight: 7 }}
          />
          {error}
        </div>
      )}

      {/* Financial overview */}
      <h2 style={{ fontSize: '16px', marginBottom: '15px' }}>
        Financial Overview
      </h2>

      <div style={styles.grid}>
        {financeCards.map((item) => (
          <div style={styles.card} key={item.label}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <p style={styles.metricLabel}>{item.label}</p>
              {item.icon}
            </div>

            <p style={styles.metricValue}>{item.value}</p>
            <p style={styles.metricDescription}>{item.description}</p>
          </div>
        ))}
      </div>

      {/* Monthly trend */}
      <div style={styles.sectionGrid}>
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Income vs Expenses</h2>

          <div style={{
            display: 'flex',
            gap: '18px',
            marginBottom: '22px',
            flexWrap: 'wrap',
          }}>
            <span style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              color: '#82766f',
            }}>
              <span style={{
                width: '9px',
                height: '9px',
                background: '#39834d',
                borderRadius: '3px',
              }} />
              Income
            </span>

            <span style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              color: '#82766f',
            }}>
              <span style={{
                width: '9px',
                height: '9px',
                background: '#b75a43',
                borderRadius: '3px',
              }} />
              Expenses
            </span>
          </div>

          {finances.monthlyTrend.every(
            (item) => item.income === 0 && item.expenses === 0
          ) ? (
            <div style={styles.empty}>
              No financial transactions recorded in the last six months.
            </div>
          ) : (
            <div style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '10px',
              height: '205px',
              paddingTop: '10px',
            }}>
              {finances.monthlyTrend.map((item, index) => (
                <div
                  key={`${item.month}-${index}`}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <div style={{
                    width: '100%',
                    flex: 1,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    gap: '4px',
                  }}>
                    <div
                      title={`Income: ${formatCurrency(item.income)}`}
                      style={{
                        width: '35%',
                        maxWidth: '22px',
                        height: `${Math.max(2, (item.income / maxMonthlyAmount) * 100)}%`,
                        background: '#39834d',
                        borderRadius: '5px 5px 0 0',
                      }}
                    />

                    <div
                      title={`Expenses: ${formatCurrency(item.expenses)}`}
                      style={{
                        width: '35%',
                        maxWidth: '22px',
                        height: `${Math.max(2, (item.expenses / maxMonthlyAmount) * 100)}%`,
                        background: '#b75a43',
                        borderRadius: '5px 5px 0 0',
                      }}
                    />
                  </div>

                  <span style={{
                    color: '#82766f',
                    fontSize: '10px',
                  }}>
                    {item.month}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Task summary */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Task Performance</h2>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px',
          }}>
            <div>
              <p style={styles.metricLabel}>Completion Rate</p>
              <p style={{
                ...styles.metricValue,
                fontSize: '31px',
              }}>
                {tasks.completionRate}%
              </p>
            </div>

            <div style={{
              background: '#f8eee9',
              padding: '13px',
              borderRadius: '12px',
            }}>
              <CheckCircle size={25} color="var(--ls-accent)" />
            </div>
          </div>

          <div style={styles.progressTrack}>
            <div style={{
              height: '100%',
              width: `${tasks.completionRate}%`,
              background: 'var(--ls-accent)',
              borderRadius: '20px',
            }} />
          </div>

          <p style={{
            fontSize: '11px',
            color: '#82766f',
            margin: '9px 0 20px',
          }}>
            {tasks.completed} of {tasks.total} tasks completed
          </p>

          {taskItems.map((item) => (
            <div style={styles.summaryRow} key={item.label}>
              <span style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                <span style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: item.color,
                }} />
                {item.label}
              </span>

              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      </div>

      {/* Expense categories and bills */}
      <div style={styles.sectionGrid}>
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Expense Categories</h2>

          {finances.expenseCategories.length === 0 ? (
            <div style={styles.empty}>
              No expense categories available yet.
            </div>
          ) : (
            <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
              <div role="img" aria-label="Expense breakdown pie chart" style={{ width: '150px', height: '150px', flex: '0 0 150px', borderRadius: '50%', background: expensePieGradient, position: 'relative' }}>
                <div style={{ position: 'absolute', inset: '31px', borderRadius: '50%', background: 'var(--ls-card)', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
                  <span style={{ color: 'var(--ls-muted)', fontSize: '10px' }}>Total expenses<strong style={{ display: 'block', color: 'var(--ls-text)', fontSize: '12px' }}>{formatCurrency(finances.totalExpenses)}</strong></span>
                </div>
              </div>
              <div style={{ display: 'grid', gap: '8px', flex: 1, minWidth: '150px' }}>
                {finances.expenseCategories.map((item, index) => (
                  <div key={item.category} style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', fontSize: '11px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}><i style={{ width: '9px', height: '9px', borderRadius: '3px', background: pieColors[index % pieColors.length] }} />{item.category}</span>
                    <strong>{formatCurrency(item.amount)}</strong>
                  </div>
                ))}
              </div>
            </div>
            {finances.expenseCategories.map((item) => (
              <div key={item.category} style={{ marginBottom: '17px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginBottom: '7px',
                  fontSize: '12px',
                }}>
                  <span>{item.category}</span>
                  <strong>{formatCurrency(item.amount)}</strong>
                </div>

                <div style={styles.progressTrack}>
                  <div style={{
                    height: '100%',
                    width: `${(item.amount / maxCategoryAmount) * 100}%`,
                    background: 'var(--ls-accent)',
                    borderRadius: '20px',
                  }} />
                </div>
              </div>
            ))}
            </>
          )}
        </div>

        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Bill Summary</h2>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px',
          }}>
            <div style={{
              padding: '13px',
              background: '#f8eee9',
              borderRadius: '11px',
            }}>
              <Receipt size={23} color="var(--ls-accent)" />
            </div>

            <div>
              <p style={styles.metricLabel}>Total Bills</p>
              <p style={{
                ...styles.metricValue,
                margin: '4px 0 0',
              }}>
                {bills.total}
              </p>
            </div>
          </div>

          <div style={styles.summaryRow}>
            <span>Total Bill Amount</span>
            <strong>{formatCurrency(bills.totalAmount)}</strong>
          </div>

          <div style={styles.summaryRow}>
            <span>Paid Bills ({bills.paid})</span>
            <strong style={{ color: '#39834d' }}>
              {formatCurrency(bills.paidAmount)}
            </strong>
          </div>

          <div style={styles.summaryRow}>
            <span>Pending Bills ({bills.pending})</span>
            <strong style={{ color: '#b47a1b' }}>
              {formatCurrency(bills.pendingAmount)}
            </strong>
          </div>
        </div>
      </div>

      <div style={styles.sectionGrid}>
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Monthly Savings Trend</h2>
          {finances.monthlyTrend.every((item) => !item.savings) ? (
            <div style={styles.empty}>Add income and expenses to see your savings trend.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${finances.monthlyTrend.length}, minmax(0, 1fr))`, gap: '12px', height: '190px', alignItems: 'end', paddingTop: '12px' }}>
              {finances.monthlyTrend.map((item) => (
                <div key={item.monthKey} title={`${item.month}: ${formatCurrency(item.savings)}`} style={{ display: 'flex', height: '100%', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <div style={{ width: '100%', flex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                    <div style={{ width: 'min(34px, 70%)', height: `${Math.max(3, (Math.abs(item.savings || 0) / maxMonthlySavings) * 100)}%`, minHeight: 3, borderRadius: '7px 7px 2px 2px', background: item.savings >= 0 ? '#39834d' : '#b33b30' }} />
                  </div>
                  <span style={{ color: '#82766f', fontSize: '10px' }}>{item.month}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>This Month at a Glance</h2>
          <div style={styles.summaryRow}><span>Income</span><strong style={{ color: '#39834d' }}>{formatCurrency(finances.monthlyIncome)}</strong></div>
          <div style={styles.summaryRow}><span>Expenses</span><strong style={{ color: '#b33b30' }}>{formatCurrency(finances.monthlyExpenses)}</strong></div>
          <div style={styles.summaryRow}><span>Savings</span><strong style={{ color: finances.monthlySavings >= 0 ? '#39834d' : '#b33b30' }}>{formatCurrency(finances.monthlySavings)}</strong></div>
          <div style={styles.summaryRow}><span>Savings rate</span><strong>{Number(finances.savingsPercentage || 0).toFixed(1)}%</strong></div>
        </div>
      </div>

      {/* Goals and subscriptions */}
      <div style={styles.sectionGrid}>
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Goal Progress</h2>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '13px',
            marginBottom: '20px',
          }}>
            <div style={{
              padding: '13px',
              background: '#f8eee9',
              borderRadius: '11px',
            }}>
              <Target size={23} color="var(--ls-accent)" />
            </div>

            <div>
              <p style={styles.metricLabel}>Average Progress</p>
              <p style={{
                ...styles.metricValue,
                margin: '4px 0 0',
              }}>
                {goals.averageProgress}%
              </p>
            </div>
          </div>

          <div style={styles.progressTrack}>
            <div style={{
              height: '100%',
              width: `${goals.averageProgress}%`,
              background: 'var(--ls-accent)',
              borderRadius: '20px',
            }} />
          </div>

          <div style={styles.summaryRow}>
            <span>Total Goals</span>
            <strong>{goals.total}</strong>
          </div>

          <div style={styles.summaryRow}>
            <span>Completed Goals</span>
            <strong style={{ color: '#39834d' }}>
              {goals.completed}
            </strong>
          </div>
        </div>

        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Subscription Overview</h2>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '13px',
            marginBottom: '20px',
          }}>
            <div style={{
              padding: '13px',
              background: '#f8eee9',
              borderRadius: '11px',
            }}>
              <CreditCard size={23} color="var(--ls-accent)" />
            </div>

            <div>
              <p style={styles.metricLabel}>Active Subscriptions</p>
              <p style={{
                ...styles.metricValue,
                margin: '4px 0 0',
              }}>
                {subscriptions.active}
              </p>
            </div>
          </div>

          <div style={styles.summaryRow}>
            <span>Total Subscriptions</span>
            <strong>{subscriptions.total}</strong>
          </div>

          <div style={styles.summaryRow}>
            <span>Estimated Monthly Cost</span>
            <strong>{formatCurrency(subscriptions.monthlyCost)}</strong>
          </div>

          <div style={styles.summaryRow}>
            <span>Estimated Yearly Cost</span>
            <strong>{formatCurrency(subscriptions.yearlyCost)}</strong>
          </div>
        </div>
      </div>

      <p style={{
        color: '#93867e',
        fontSize: '11px',
        textAlign: 'center',
        marginTop: '25px',
      }}>
        Analytics are calculated from your saved LifeSync records.
      </p>
    </div>
  )
}
