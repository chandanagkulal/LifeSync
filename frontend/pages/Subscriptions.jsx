
import { useCallback, useEffect, useState } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  CalendarDays,
  CreditCard,
  Wallet,
  TrendingUp,
  AlertCircle,
} from 'lucide-react'
import { API_URL as SERVER_URL, NOTIFICATIONS_UPDATED_EVENT } from '../services/api'
import ViewModeToggle from '../components/ViewModeToggle'

const API_URL = `${SERVER_URL}/api/subscriptions`

const emptyForm = {
  name: '',
  category: 'Entertainment',
  amount: '',
  billingCycle: 'Monthly',
  nextBillingDate: '',
  status: 'Active',
  paymentMethod: 'UPI',
  notes: '',
}

const categories = [
  'Entertainment',
  'Music',
  'Software',
  'Shopping',
  'Education',
  'Fitness',
  'Other',
]

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount || 0)

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const getDateInputValue = (date) => {
  if (!date) return ''
  return String(date).slice(0, 10)
}

async function subscriptionRequest(url, options = {}) {
  const token = localStorage.getItem('lifesyncToken')

  if (!token) {
    throw new Error('Please log in again. Authentication token not found.')
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong')
  }

  return data
}

export default function Subscriptions() {
  const [subscriptions, setSubscriptions] = useState([])
  const [summary, setSummary] = useState({
    totalSubscriptions: 0,
    activeSubscriptions: 0,
    monthlySpend: 0,
    yearlySpend: 0,
    upcomingRenewals: 0,
  })

  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [viewMode, setViewMode] = useState('cards')

  const fetchSubscriptions = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await subscriptionRequest(API_URL)

      setSubscriptions(data.subscriptions || [])
      setSummary(data.summary || {
        totalSubscriptions: 0,
        activeSubscriptions: 0,
        monthlySpend: 0,
        yearlySpend: 0,
        upcomingRenewals: 0,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSubscriptions()
  }, [fetchSubscriptions])

  const openAddForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(true)
  }

  const openEditForm = (subscription) => {
    setForm({
      name: subscription.name || '',
      category: subscription.category || 'Other',
      amount: subscription.amount ?? '',
      billingCycle: subscription.billingCycle || 'Monthly',
      nextBillingDate: getDateInputValue(subscription.nextBillingDate),
      status: subscription.status || 'Active',
      paymentMethod: subscription.paymentMethod || 'Other',
      notes: subscription.notes || '',
    })

    setEditingId(subscription._id)
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (Number(form.amount) <= 0) {
      setError('Amount must be greater than zero.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const payload = {
        ...form,
        amount: Number(form.amount),
      }

      if (editingId) {
        await subscriptionRequest(`${API_URL}/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
      } else {
        await subscriptionRequest(API_URL, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT))
      }

      closeForm()
      await fetchSubscriptions()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this subscription?')) {
      return
    }

    try {
      setError('')

      await subscriptionRequest(`${API_URL}/${id}`, {
        method: 'DELETE',
      })

      await fetchSubscriptions()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleStatusChange = async (subscription, status) => {
    try {
      setError('')

      await subscriptionRequest(`${API_URL}/${subscription._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })

      await fetchSubscriptions()
    } catch (err) {
      setError(err.message)
    }
  }

  const filteredSubscriptions = subscriptions.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase())

    const matchesFilter =
      filter === 'All' || item.status === filter

    return matchesSearch && matchesFilter
  })

  const styles = {
    page: {
      padding: '0',
      background: '#fcf9f5',
      minHeight: '100vh',
      color: '#342b27',
      fontFamily: 'Manrope, sans-serif',
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '15px',
      flexWrap: 'wrap',
      marginBottom: '25px',
    },
    heading: {
      margin: 0,
      fontSize: '27px',
      fontWeight: 800,
    },
    subtitle: {
      color: '#82766f',
      margin: '7px 0 0',
      fontSize: '14px',
    },
    primaryButton: {
      background: 'var(--ls-accent)',
      color: '#fff',
      border: 'none',
      borderRadius: '9px',
      padding: '12px 17px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      cursor: 'pointer',
      fontWeight: 700,
    },
    stats: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
      gap: '16px',
      marginBottom: '25px',
    },
    card: {
      background: '#fff',
      border: '1px solid #eee7df',
      borderRadius: '13px',
      padding: '19px',
      minWidth: 0,
    },
    statLabel: {
      color: '#82766f',
      fontSize: '13px',
      marginBottom: '10px',
    },
    statValue: {
      fontSize: '23px',
      fontWeight: 800,
      margin: 0,
      overflowWrap: 'anywhere',
    },
    toolbar: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '12px',
      marginBottom: '18px',
    },
    searchBox: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      background: '#fff',
      border: '1px solid #eee7df',
      borderRadius: '9px',
      padding: '0 12px',
      minWidth: '220px',
      flex: '1',
      maxWidth: '350px',
    },
    searchInput: {
      border: 'none',
      outline: 'none',
      padding: '11px 0',
      width: '100%',
      fontSize: '14px',
      background: 'transparent',
    },
    select: {
      border: '1px solid #e8ded5',
      borderRadius: '8px',
      padding: '10px',
      background: '#fff',
      color: '#342b27',
      outline: 'none',
    },
    tableWrap: {
      overflowX: 'auto',
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      minWidth: '850px',
    },
    th: {
      textAlign: 'left',
      padding: '14px 12px',
      color: '#82766f',
      fontSize: '12px',
      fontWeight: 700,
      borderBottom: '1px solid #eee7df',
      whiteSpace: 'nowrap',
    },
    td: {
      padding: '15px 12px',
      borderBottom: '1px solid #f1ece7',
      fontSize: '13px',
      verticalAlign: 'middle',
    },
    badge: {
      display: 'inline-block',
      padding: '5px 9px',
      borderRadius: '20px',
      fontSize: '11px',
      fontWeight: 700,
    },
    actions: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    },
    iconButton: {
      border: '1px solid #eee7df',
      background: '#fff',
      borderRadius: '7px',
      padding: '7px',
      cursor: 'pointer',
      display: 'inline-flex',
    },
    error: {
      background: '#fff0ed',
      color: '#a52f20',
      border: '1px solid #f2c5bb',
      borderRadius: '8px',
      padding: '12px',
      marginBottom: '15px',
      fontSize: '13px',
    },
    overlay: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(30, 20, 15, 0.45)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '15px',
      zIndex: 1000,
      overflowY: 'auto',
    },
    modal: {
      background: '#fff',
      borderRadius: '15px',
      padding: '25px',
      width: '100%',
      maxWidth: '620px',
      maxHeight: '90vh',
      overflowY: 'auto',
    },
    formGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
      gap: '15px',
    },
    field: {
      display: 'flex',
      flexDirection: 'column',
      gap: '7px',
      fontSize: '13px',
      fontWeight: 700,
    },
    input: {
      width: '100%',
      boxSizing: 'border-box',
      padding: '11px',
      border: '1px solid #e8ded5',
      borderRadius: '8px',
      outlineColor: 'var(--ls-accent)',
      fontSize: '13px',
      background: '#fff',
    },
    formActions: {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: '10px',
      marginTop: '22px',
    },
    secondaryButton: {
      border: '1px solid #e8ded5',
      background: '#fff',
      color: '#51443d',
      borderRadius: '8px',
      padding: '10px 15px',
      cursor: 'pointer',
      fontWeight: 700,
    },
  }

  const statItems = [
    {
      label: 'Total Subscriptions',
      value: summary.totalSubscriptions,
      icon: <RefreshCw size={20} color="var(--ls-accent)" />,
    },
    {
      label: 'Active Subscriptions',
      value: summary.activeSubscriptions,
      icon: <CreditCard size={20} color="var(--ls-accent)" />,
    },
    {
      label: 'Monthly Spending',
      value: formatCurrency(summary.monthlySpend),
      icon: <Wallet size={20} color="var(--ls-accent)" />,
    },
    {
      label: 'Upcoming Renewals (30 days)',
      value: summary.upcomingRenewals,
      icon: <CalendarDays size={20} color="var(--ls-accent)" />,
    },
  ]

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>Subscriptions</h1>
          <p style={styles.subtitle}>
            Manage recurring payments and track renewal dates.
          </p>
        </div>

        <button style={styles.primaryButton} onClick={openAddForm}>
          <Plus size={18} />
          Add Subscription
        </button>
      </div>

      {error && (
        <div style={styles.error}>
          <AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 7 }} />
          {error}
        </div>
      )}

      <div style={styles.stats}>
        {statItems.map((item) => (
          <div style={styles.card} key={item.label}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}>
              <span style={styles.statLabel}>{item.label}</span>
              {item.icon}
            </div>
            <p style={styles.statValue}>{item.value}</p>
          </div>
        ))}
      </div>

      <div style={styles.card}>
        <div style={styles.toolbar}>
          <div style={styles.searchBox}>
            <Search size={17} color="#82766f" />
            <input
              style={styles.searchInput}
              placeholder="Search subscriptions..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            style={styles.select}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <ViewModeToggle value={viewMode} onChange={setViewMode} label="Subscriptions view" />
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', padding: '35px', color: '#82766f' }}>
            Loading subscriptions...
          </p>
        ) : filteredSubscriptions.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '35px', color: '#82766f' }}>
            No subscriptions found. Add your first subscription to get started.
          </p>
        ) : (
          <>
          <div className="record-card-grid" style={{ display: viewMode === 'cards' ? 'grid' : 'none' }}>
            {filteredSubscriptions.map((item) => (
              <article className="record-card" key={item._id}>
                <div className="record-card-head">
                  <div>
                    <h4 className="record-card-title">{item.name}</h4>
                    <div className="record-card-subtitle">{item.category}</div>
                  </div>
                  <span className={`record-card-status ${item.status === 'Active' ? 'success' : item.status === 'Paused' ? 'warning' : 'danger'}`}>{item.status}</span>
                </div>
                <div className="record-card-value">{formatCurrency(item.amount)}<span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ls-muted)' }}> / {(item.billingCycle || 'Monthly').toLowerCase()}</span></div>
                <div className="record-card-details">
                  <div className="record-card-detail"><span>Next renewal</span><strong>{formatDate(item.nextBillingDate)}</strong></div>
                  <div className="record-card-detail"><span>Payment</span><strong>{item.paymentMethod || '—'}</strong></div>
                  {item.notes && <div className="record-card-subtitle">{item.notes}</div>}
                  <div className="record-card-detail"><span>Status</span>
                    <select value={item.status} onChange={(event) => handleStatusChange(item, event.target.value)} style={{ ...styles.select, ...{ padding: '5px 8px', fontSize: '10px' } }}>
                      <option value="Active">Active</option><option value="Paused">Paused</option><option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className="record-card-actions">
                    <button type="button" title="Edit subscription" onClick={() => openEditForm(item)}><Pencil size={15} /></button>
                    <button type="button" title="Delete subscription" onClick={() => handleDelete(item._id)}><Trash2 size={15} /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="record-table-wrap" style={{ display: viewMode === 'table' ? 'block' : 'none' }}>
            <table className="record-table" style={styles.table}>
              <thead>
                <tr>
                  {[
                    'Service',
                    'Category',
                    'Amount',
                    'Billing Cycle',
                    'Next Renewal',
                    'Status',
                    'Payment',
                    'Actions',
                  ].map((heading) => (
                    <th style={styles.th} key={heading}>{heading}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredSubscriptions.map((item) => {
                  const statusColors = {
                    Active: { background: '#e8f5eb', color: '#28743c' },
                    Paused: { background: '#fff4df', color: '#9a6711' },
                    Cancelled: { background: '#fcebea', color: '#a33a32' },
                  }

                  return (
                    <tr key={item._id}>
                      <td style={styles.td}>
                        <strong>{item.name}</strong>
                        {item.notes && (
                          <div style={{ color: '#96877f', fontSize: '11px', marginTop: '4px' }}>
                            {item.notes}
                          </div>
                        )}
                      </td>

                      <td style={styles.td}>{item.category}</td>
                      <td style={styles.td}>
                        <strong>{formatCurrency(item.amount)}</strong>
                      </td>
                      <td style={styles.td}>{item.billingCycle}</td>
                      <td style={styles.td}>{formatDate(item.nextBillingDate)}</td>

                      <td style={styles.td}>
                        <select
                          value={item.status}
                          onChange={(event) =>
                            handleStatusChange(item, event.target.value)
                          }
                          style={{
                            ...styles.select,
                            ...statusColors[item.status],
                            padding: '6px 8px',
                            fontSize: '11px',
                          }}
                        >
                          <option value="Active">Active</option>
                          <option value="Paused">Paused</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>

                      <td style={styles.td}>{item.paymentMethod}</td>

                      <td style={styles.td}>
                        <div style={styles.actions}>
                          <button
                            style={styles.iconButton}
                            title="Edit"
                            onClick={() => openEditForm(item)}
                          >
                            <Pencil size={15} color="var(--ls-accent)" />
                          </button>

                          <button
                            style={styles.iconButton}
                            title="Delete"
                            onClick={() => handleDelete(item._id)}
                          >
                            <Trash2 size={15} color="#b33b30" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <div style={{ ...styles.card, marginTop: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
          <TrendingUp color="var(--ls-accent)" size={20} />
          <strong>Annual Subscription Estimate</strong>
        </div>
        <p style={{ fontSize: '23px', fontWeight: 800, margin: '12px 0 5px' }}>
          {formatCurrency(summary.yearlySpend)}
        </p>
        <p style={{ color: '#82766f', fontSize: '12px', margin: 0 }}>
          Estimated yearly cost based on your active subscriptions.
        </p>
      </div>

      {showForm && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '21px' }}>
                  {editingId ? 'Edit Subscription' : 'Add Subscription'}
                </h2>
                <p style={{ color: '#82766f', fontSize: '12px', marginBottom: 0 }}>
                  Enter the subscription details below.
                </p>
              </div>

              <button
                style={styles.iconButton}
                onClick={closeForm}
                type="button"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={styles.formGrid}>
                <label style={styles.field}>
                  Subscription Name *
                  <input
                    style={styles.input}
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Netflix"
                    required
                    maxLength={100}
                  />
                </label>

                <label style={styles.field}>
                  Category
                  <select
                    style={styles.input}
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <label style={styles.field}>
                  Amount (₹) *
                  <input
                    style={styles.input}
                    type="number"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 499"
                    required
                  />
                </label>

                <label style={styles.field}>
                  Billing Cycle *
                  <select
                    style={styles.input}
                    name="billingCycle"
                    value={form.billingCycle}
                    onChange={handleChange}
                    required
                  >
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </label>

                <label style={styles.field}>
                  Next Billing Date *
                  <input
                    style={styles.input}
                    type="date"
                    name="nextBillingDate"
                    value={form.nextBillingDate}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label style={styles.field}>
                  Status
                  <select
                    style={styles.input}
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Paused">Paused</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </label>

                <label style={styles.field}>
                  Payment Method
                  <select
                    style={styles.input}
                    name="paymentMethod"
                    value={form.paymentMethod}
                    onChange={handleChange}
                  >
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label style={styles.field}>
                  Notes
                  <input
                    style={styles.input}
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="Optional notes"
                    maxLength={300}
                  />
                </label>
              </div>

              <div style={styles.formActions}>
                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={styles.primaryButton}
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Subscription'
                      : 'Save Subscription'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
