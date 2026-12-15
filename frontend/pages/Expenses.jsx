
import { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  X,
  TrendingUp,
  TrendingDown,
  Wallet,
} from 'lucide-react'
import { API_URL as SERVER_URL, FINANCE_UPDATED_EVENT } from '../services/api'
import ViewModeToggle from '../components/ViewModeToggle'

const API_URL = `${SERVER_URL}/api/expenses`

const expenseCategories = [
  'Food & Groceries', 'Transport', 'Shopping', 'Health', 'Education',
  'Entertainment', 'Bills', 'Other',
  // Keep legacy category values selectable for old records.
  'Food',
]

const incomeCategories = [
  'Salary', 'Freelancing', 'Business', 'Part-time Work', 'Investments', 'Gifts', 'Other Income',
  // Keep legacy category values selectable for old records.
  'Freelance', 'Investment', 'Gift', 'Other',
]

function todayLocalDate() {
  const today = new Date()
  const offset = today.getTimezoneOffset()

  return new Date(today.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

function formatDate(date) {
  if (!date) return ''
  return String(date).slice(0, 10)
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount || 0)
}

async function expenseApiRequest(url, options = {}) {
  const token = localStorage.getItem('lifesyncToken')

  if (!token) {
    throw new Error('Please log in again. Authentication token not found.')
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong.')
  }

  return data
}

function Expenses() {
  const [transactions, setTransactions] = useState([])
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    monthlySavings: 0,
    savingsPercentage: 0,
  })

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [filter, setFilter] = useState('All')
  const [viewMode, setViewMode] = useState('cards')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [startDateFilter, setStartDateFilter] = useState('')
  const [endDateFilter, setEndDateFilter] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    type: 'Expense',
    title: '',
    amount: '',
    category: 'Food & Groceries',
    date: todayLocalDate(),
    paymentMethod: 'UPI',
    notes: '',
  })

  // Load transactions from MongoDB
  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await expenseApiRequest(API_URL)

      setTransactions(data.transactions || [])
      setSummary(
        data.summary || {
          totalIncome: 0,
          totalExpenses: 0,
          balance: 0,
          monthlyIncome: 0,
          monthlyExpenses: 0,
          monthlySavings: 0,
          savingsPercentage: 0,
        }
      )
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTransactions()
  }, [fetchTransactions])

  // Handle input changes
  function handleChange(event) {
    const { name, value } = event.target

    setFormData((previousData) => {
      const updatedData = {
        ...previousData,
        [name]: value,
      }

      if (name === 'type') {
        updatedData.category =
          value === 'Income' ? 'Salary' : 'Food & Groceries'
      }

      return updatedData
    })
  }

  // Reset form
  function resetForm() {
    setFormData({
      type: 'Expense',
      title: '',
      amount: '',
      category: 'Food & Groceries',
      date: todayLocalDate(),
      paymentMethod: 'UPI',
      notes: '',
    })

    setEditingId(null)
    setShowForm(false)
  }

  // Open add transaction form
  function openAddForm() {
    setError('')
    resetForm()
    setShowForm(true)
  }

  // Add or update transaction
  async function handleSubmit(event) {
    event.preventDefault()

    if (
      !formData.title.trim() ||
      !formData.amount ||
      Number(formData.amount) <= 0 ||
      !formData.date
    ) {
      setError('Please enter valid transaction details.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const isEditing = editingId !== null

      const url = isEditing
        ? `${API_URL}/${editingId}`
        : API_URL

      await expenseApiRequest(url, {
        method: isEditing ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...formData,
          title: formData.title.trim(),
          amount: Number(formData.amount),
        }),
      })

      resetForm()
      window.dispatchEvent(new Event(FINANCE_UPDATED_EVENT))
      await fetchTransactions()
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  // Edit transaction
  function handleEdit(transaction) {
    setError('')
    setEditingId(transaction._id)

    setFormData({
      type: transaction.type,
      title: transaction.title,
      amount: String(transaction.amount),
      category: transaction.category,
      date: formatDate(transaction.date),
      paymentMethod: transaction.paymentMethod || 'Other',
      notes: transaction.notes || '',
    })

    setShowForm(true)
  }

  // Delete transaction
  async function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this transaction?'
    )

    if (!confirmed) return

    try {
      setError('')

      await expenseApiRequest(`${API_URL}/${id}`, {
        method: 'DELETE',
      })

      window.dispatchEvent(new Event(FINANCE_UPDATED_EVENT))
      await fetchTransactions()
    } catch (error) {
      setError(error.message)
    }
  }

  const filteredTransactions =
    transactions
      .filter((transaction) => {
        const matchesType = filter === 'All' || transaction.type === filter
        const query = search.trim().toLowerCase()
        const matchesSearch = !query || [transaction.title, transaction.category, transaction.notes]
          .some((value) => String(value || '').toLowerCase().includes(query))
        const matchesCategory = categoryFilter === 'All' || transaction.category === categoryFilter
        const transactionDate = formatDate(transaction.date)
        const matchesStart = !startDateFilter || transactionDate >= startDateFilter
        const matchesEnd = !endDateFilter || transactionDate <= endDateFilter
        return matchesType && matchesSearch && matchesCategory && matchesStart && matchesEnd
      })
      .sort((a, b) => {
        const dateDifference = new Date(a.date) - new Date(b.date)
        return sortOrder === 'oldest' ? dateDifference : -dateDifference
      })

  const transactionCategories = Array.from(new Set(transactions.map((item) => item.category))).sort()

  const monthlyTrend = Array.from({ length: 6 }, (_, index) => {
    const offset = 5 - index
    const date = new Date(new Date().getFullYear(), new Date().getMonth() - offset, 1)
    const monthTransactions = transactions.filter((transaction) => {
      const day = formatDate(transaction.date)
      const transactionDate = new Date(`${day}T12:00:00`)
      return transactionDate.getFullYear() === date.getFullYear() && transactionDate.getMonth() === date.getMonth()
    })
    const income = monthTransactions.filter((item) => item.type === 'Income').reduce((sum, item) => sum + Number(item.amount || 0), 0)
    const expenses = monthTransactions.filter((item) => item.type === 'Expense').reduce((sum, item) => sum + Number(item.amount || 0), 0)
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: date.toLocaleDateString('en-IN', { month: 'short' }),
      income,
      expenses,
      savings: income - expenses,
    }
  })
  const maxMonthlySavings = Math.max(1, ...monthlyTrend.map((item) => Math.abs(item.savings)))
  const incomeExpenseTotal = Number(summary.totalIncome || 0) + Number(summary.totalExpenses || 0)
  const incomePieAngle = incomeExpenseTotal ? (Number(summary.totalIncome || 0) / incomeExpenseTotal) * 360 : 0

  const categories =
    formData.type === 'Income'
      ? incomeCategories
      : expenseCategories

  const cardStyle = {
    background: '#ffffff',
    border: '1px solid #eee7df',
    borderRadius: '12px',
    padding: '22px',
  }

  const inputStyle = {
    width: '100%',
    padding: '11px 12px',
    border: '1px solid #e5ded5',
    borderRadius: '7px',
    background: '#fff',
    fontSize: '14px',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  }

  const labelStyle = {
    display: 'block',
    marginBottom: '8px',
    fontSize: '13px',
    fontWeight: 600,
    color: '#51463f',
  }

  const primaryButton = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '11px 17px',
    border: 'none',
    borderRadius: '7px',
    background: 'var(--ls-accent)',
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
  }

  return (
    <div className="finance-page"
      style={{
        padding: 0,
        color: '#332a25',
        fontFamily: 'inherit',
      }}
    >
      {/* Page header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '15px',
          flexWrap: 'wrap',
          marginBottom: '25px',
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 7px', fontSize: '27px' }}>
            Personal Finance
          </h1>
          <p style={{ margin: 0, color: '#81766e', fontSize: '14px' }}>
            Track income, expenses, and savings in one place.
          </p>
        </div>

        <button
          type="button"
          style={primaryButton}
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add Transaction
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          style={{
            background: '#fff0ed',
            border: '1px solid #f2c9c0',
            color: 'var(--ls-accent)',
            padding: '12px 15px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          {error}
        </div>
      )}

      <section className="finance-summary-section">
        <div className="finance-summary-heading">
          <div><span>YOUR FINANCES</span><h2>All-time totals</h2></div>
          <p>Since you started tracking in LifeSync</p>
        </div>
        <div className="finance-summary-grid finance-summary-lifetime">
          <article className="finance-summary-card finance-income-card">
            <div className="finance-summary-label"><span>Total Income</span><i><TrendingUp size={19} /></i></div>
            <strong>{formatCurrency(summary.totalIncome)}</strong>
            <small>All recorded income</small>
          </article>
          <article className="finance-summary-card finance-expense-card">
            <div className="finance-summary-label"><span>Total Expenses</span><i><TrendingDown size={19} /></i></div>
            <strong>{formatCurrency(summary.totalExpenses)}</strong>
            <small>All recorded expenses</small>
          </article>
          <article className="finance-summary-card finance-balance-card">
            <div className="finance-summary-label"><span>Remaining Balance</span><i><Wallet size={19} /></i></div>
            <strong>{formatCurrency(summary.balance)}</strong>
            <small>Total income minus expenses</small>
          </article>
        </div>
      </section>

      <section className="finance-summary-section finance-month-section">
        <div className="finance-summary-heading">
          <div><span>MONTHLY BREAKDOWN</span><h2>This month</h2></div>
          <p>{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="finance-summary-grid finance-summary-monthly">
          <article className="finance-summary-card finance-income-card">
            <div className="finance-summary-label"><span>Monthly Income</span><i><TrendingUp size={19} /></i></div>
            <strong>{formatCurrency(summary.monthlyIncome)}</strong>
            <small>Income received this month</small>
          </article>
          <article className="finance-summary-card finance-expense-card">
            <div className="finance-summary-label"><span>Monthly Expenses</span><i><TrendingDown size={19} /></i></div>
            <strong>{formatCurrency(summary.monthlyExpenses)}</strong>
            <small>Spending this month</small>
          </article>
          <article className={`finance-summary-card ${summary.monthlySavings >= 0 ? 'finance-savings-card' : 'finance-expense-card'}`}>
            <div className="finance-summary-label"><span>Monthly Savings</span><i><Wallet size={19} /></i></div>
            <strong>{formatCurrency(summary.monthlySavings)}</strong>
            <small>Income minus expenses this month</small>
          </article>
          <article className="finance-summary-card finance-rate-card">
            <div className="finance-summary-label"><span>Savings Percentage</span><i><TrendingUp size={19} /></i></div>
            <strong>{Number(summary.savingsPercentage || 0).toFixed(1)}%</strong>
            <small>Of this month’s income saved</small>
          </article>
        </div>
      </section>

      <section className="finance-chart-grid" aria-label="Financial charts">
        <article className="finance-chart-card">
          <div className="finance-chart-heading">
            <div><span>ALL RECORDED</span><h2>Income vs expenses</h2></div>
          </div>
          {!incomeExpenseTotal ? (
            <div className="finance-chart-empty">Your income and expense chart will appear after you add transactions.</div>
          ) : (
            <div className="finance-pie-layout">
              <div className="finance-pie-chart" style={{ '--income-angle': `${incomePieAngle}deg` }} role="img" aria-label={`Income ${formatCurrency(summary.totalIncome)}; expenses ${formatCurrency(summary.totalExpenses)}`}>
                <div><span>Total</span><strong>{formatCurrency(incomeExpenseTotal)}</strong></div>
              </div>
              <div className="finance-pie-legend">
                <div><i className="legend-income" /><span>Income</span><strong>{formatCurrency(summary.totalIncome)}</strong></div>
                <div><i className="legend-expenses" /><span>Expenses</span><strong>{formatCurrency(summary.totalExpenses)}</strong></div>
              </div>
            </div>
          )}
        </article>

        <article className="finance-chart-card">
          <div className="finance-chart-heading">
            <div><span>LAST 6 MONTHS</span><h2>Monthly savings</h2></div>
            <span className="finance-chart-caption">Income minus expenses</span>
          </div>
          {monthlyTrend.every((item) => item.income === 0 && item.expenses === 0) ? (
            <div className="finance-chart-empty">Your savings trend will appear after you add transactions.</div>
          ) : (
            <div className="finance-bar-chart savings-chart">
              {monthlyTrend.map((item) => (
                <div className="finance-bar-month" key={item.key}>
                  <div className="finance-bar-pair savings-bar-pair">
                    <span className={`finance-bar savings ${item.savings < 0 ? 'negative' : ''}`} style={{ height: `${item.savings ? Math.max(4, (Math.abs(item.savings) / maxMonthlySavings) * 100) : 0}%` }} title={`${item.label} savings: ${formatCurrency(item.savings)}`} />
                  </div>
                  <span className="finance-bar-label">{item.label}</span>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      {/* Add and edit form */}
      {showForm && (
        <div style={{ ...cardStyle, marginBottom: '25px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
            }}
          >
            <h3 style={{ margin: 0 }}>
              {editingId ? 'Edit Transaction' : 'Add Transaction'}
            </h3>

            <button
              type="button"
              onClick={resetForm}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
              }}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: '17px',
              }}
            >
              <div>
                <label style={labelStyle}>Transaction Type</label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  style={inputStyle}
                >
                  <option value="Expense">Expense</option>
                  <option value="Income">Income</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Title</label>
                <input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Enter transaction title"
                  maxLength={100}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Amount (₹)</label>
                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleChange}
                  placeholder="Enter amount"
                  min="0.01"
                  step="0.01"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Category</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  style={inputStyle}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Date</label>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Payment Method</label>
                <select
                  name="paymentMethod"
                  value={formData.paymentMethod}
                  onChange={handleChange}
                  style={inputStyle}
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Description (Optional)</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Add a description"
                  maxLength={1000}
                  rows={3}
                  style={{
                    ...inputStyle,
                    resize: 'vertical',
                  }}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                marginTop: '20px',
              }}
            >
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                style={{
                  padding: '10px 17px',
                  border: '1px solid #e5ded5',
                  background: '#fff',
                  borderRadius: '7px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                style={primaryButton}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Save Changes'
                    : 'Add Transaction'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transaction list */}
      <div className="finance-transactions-panel" style={cardStyle}>
        <div className="finance-transactions-header">
          <div><h3>All Transactions</h3><span>{filteredTransactions.length} {filteredTransactions.length === 1 ? 'record' : 'records'}</span></div>
          <ViewModeToggle value={viewMode} onChange={setViewMode} label="Transaction view" />
        </div>
        <div className="finance-transaction-filters">
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            style={{
              ...inputStyle,
              width: 'auto',
              minWidth: '130px',
            }}
          >
            <option value="All">All Transactions</option>
            <option value="Income">Income</option>
            <option value="Expense">Expenses</option>
          </select>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search transactions"
            aria-label="Search transactions"
            style={{ ...inputStyle, width: '190px' }}
          />
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category" style={{ ...inputStyle, width: 'auto', minWidth: '150px' }}>
            <option value="All">All Categories</option>
            {transactionCategories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <label style={{ color: '#81766e', fontSize: '12px' }}>From <input type="date" value={startDateFilter} onChange={(event) => setStartDateFilter(event.target.value)} aria-label="Start date" style={{ ...inputStyle, width: 'auto' }} /></label>
          <label style={{ color: '#81766e', fontSize: '12px' }}>To <input type="date" value={endDateFilter} onChange={(event) => setEndDateFilter(event.target.value)} aria-label="End date" style={{ ...inputStyle, width: 'auto' }} /></label>
          <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} aria-label="Sort transactions by date" style={{ ...inputStyle, width: 'auto', minWidth: '130px' }}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        {loading ? (
          <p style={{ color: '#81766e', textAlign: 'center', padding: '25px' }}>
            Loading transactions...
          </p>
        ) : filteredTransactions.length === 0 ? (
          <p style={{ color: '#81766e', textAlign: 'center', padding: '25px' }}>
            No transactions found. Add your first transaction!
          </p>
        ) : (
          <>
          <div className="record-card-grid" style={{ display: viewMode === 'cards' ? 'grid' : 'none' }}>
            {filteredTransactions.map((transaction) => (
              <article className="record-card" key={transaction._id}>
                <div className="record-card-head">
                  <div>
                    <h4 className="record-card-title">{transaction.title}</h4>
                    <div className="record-card-subtitle">{transaction.category}</div>
                  </div>
                  <span className={`record-card-status ${transaction.type === 'Income' ? 'success' : 'danger'}`}>{transaction.type}</span>
                </div>
                <div className="record-card-value" style={{ color: transaction.type === 'Income' ? '#26845b' : '#c44d40' }}>
                  {transaction.type === 'Income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                </div>
                <div className="record-card-details">
                  <div className="record-card-detail"><span>Date</span><strong>{formatDate(transaction.date)}</strong></div>
                  <div className="record-card-detail"><span>Payment</span><strong>{transaction.paymentMethod || '—'}</strong></div>
                  {transaction.notes && <div className="record-card-subtitle">{transaction.notes}</div>}
                  <div className="record-card-actions">
                    <button type="button" title="Edit transaction" onClick={() => handleEdit(transaction)}><Pencil size={15} /></button>
                    <button type="button" title="Delete transaction" onClick={() => handleDelete(transaction._id)}><Trash2 size={15} /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="record-table-wrap" style={{ display: viewMode === 'table' ? 'block' : 'none' }}>
            <table
              className="record-table"
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'left',
                minWidth: '760px',
              }}
            >
              <thead>
                <tr style={{ background: '#fcf9f5' }}>
                  {[
                    'Date',
                    'Transaction Title',
                    'Category',
                    'Type',
                    'Payment Method',
                    'Amount',
                    'Actions',
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: '14px 12px',
                        fontSize: '12px',
                        color: '#81766e',
                        borderBottom: '1px solid #eee7df',
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((transaction) => (
                  <tr key={transaction._id}>
                    <td style={{ padding: '14px 12px' }}>{formatDate(transaction.date)}</td>

                    <td style={{ padding: '14px 12px' }}>
                      <strong>{transaction.title}</strong>
                      {transaction.notes && (
                        <div style={{ color: '#81766e', fontSize: '12px' }}>
                          {transaction.notes}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '14px 12px' }}>
                      {transaction.category}
                    </td>

                    <td style={{ padding: '14px 12px' }}>
                      <span style={{ color: transaction.type === 'Income' ? '#26845b' : '#c44d40', fontWeight: 700 }}>{transaction.type}</span>
                    </td>

                    <td style={{ padding: '14px 12px' }}>
                      {transaction.paymentMethod}
                    </td>

                    <td
                      style={{
                        padding: '14px 12px',
                        fontWeight: 600,
                        color:
                          transaction.type === 'Income'
                            ? '#26845b'
                            : '#c44d40',
                      }}
                    >
                      {transaction.type === 'Income' ? '+' : '-'}
                      {formatCurrency(transaction.amount)}
                    </td>

                    <td style={{ padding: '14px 12px' }}>
                      <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                          type="button"
                          title="Edit transaction"
                          onClick={() => handleEdit(transaction)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--ls-accent)',
                            cursor: 'pointer',
                          }}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          title="Delete transaction"
                          onClick={() => handleDelete(transaction._id)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#c44d40',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Expenses
