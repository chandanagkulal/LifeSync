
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
import { API_URL as SERVER_URL } from '../services/api'

const API_URL = `${SERVER_URL}/api/expenses`

const expenseCategories = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Health',
  'Education',
  'Entertainment',
  'Other',
]

const incomeCategories = [
  'Salary',
  'Freelance',
  'Business',
  'Investment',
  'Gift',
  'Other',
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
  })

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [filter, setFilter] = useState('All')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    type: 'Expense',
    title: '',
    amount: '',
    category: 'Food',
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
          value === 'Income' ? 'Salary' : 'Food'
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
      category: 'Food',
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

      await fetchTransactions()
    } catch (error) {
      setError(error.message)
    }
  }

  const filteredTransactions =
    filter === 'All'
      ? transactions
      : transactions.filter(
          (transaction) => transaction.type === filter
        )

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
    background: '#9f402d',
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
  }

  return (
    <div
      style={{
        padding: '4px',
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
            Expenses
          </h1>
          <p style={{ margin: 0, color: '#81766e', fontSize: '14px' }}>
            Manage your income and expenses in one place.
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
            color: '#9f402d',
            padding: '12px 15px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '16px',
          marginBottom: '25px',
        }}
      >
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#81766e', fontSize: '14px' }}>
              Total Income
            </span>
            <TrendingUp color="#26845b" size={21} />
          </div>
          <h2 style={{ color: '#26845b', margin: '15px 0 0' }}>
            {formatCurrency(summary.totalIncome)}
          </h2>
        </div>

        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#81766e', fontSize: '14px' }}>
              Total Expenses
            </span>
            <TrendingDown color="#c44d40" size={21} />
          </div>
          <h2 style={{ color: '#c44d40', margin: '15px 0 0' }}>
            {formatCurrency(summary.totalExpenses)}
          </h2>
        </div>

        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#81766e', fontSize: '14px' }}>
              Available Balance
            </span>
            <Wallet color="#9f402d" size={21} />
          </div>
          <h2 style={{ color: '#9f402d', margin: '15px 0 0' }}>
            {formatCurrency(summary.balance)}
          </h2>
        </div>
      </div>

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
                <label style={labelStyle}>Notes (Optional)</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Add additional information"
                  maxLength={300}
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
      <div style={cardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '15px',
            flexWrap: 'wrap',
            marginBottom: '20px',
          }}
        >
          <h3 style={{ margin: 0 }}>All Transactions</h3>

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
          <div style={{ overflowX: 'auto' }}>
            <table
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
                    'Title',
                    'Type',
                    'Category',
                    'Date',
                    'Payment',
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
                    <td style={{ padding: '14px 12px' }}>
                      <strong>{transaction.title}</strong>
                      {transaction.notes && (
                        <div style={{ color: '#81766e', fontSize: '12px' }}>
                          {transaction.notes}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '14px 12px' }}>
                      <span
                        style={{
                          color:
                            transaction.type === 'Income'
                              ? '#26845b'
                              : '#c44d40',
                          fontWeight: 600,
                        }}
                      >
                        {transaction.type}
                      </span>
                    </td>

                    <td style={{ padding: '14px 12px' }}>
                      {transaction.category}
                    </td>

                    <td style={{ padding: '14px 12px' }}>
                      {formatDate(transaction.date)}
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
                            color: '#9f402d',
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
        )}
      </div>
    </div>
  )
}

export default Expenses
