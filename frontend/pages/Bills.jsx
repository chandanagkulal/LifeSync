
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Receipt,
  IndianRupee,
  CalendarDays,
} from 'lucide-react'
import { API_URL as SERVER_URL, NOTIFICATIONS_UPDATED_EVENT } from '../services/api'
import ViewModeToggle from '../components/ViewModeToggle'

const API_URL = `${SERVER_URL}/api/bills`

const categories = [
  'Electricity',
  'Water',
  'Internet',
  'Rent',
  'Mobile',
  'Insurance',
  'Loan',
  'Other',
]

const recurrenceOptions = ['One-time', 'Monthly', 'Quarterly', 'Yearly']

const emptyForm = {
  title: '',
  category: 'Electricity',
  amount: '',
  dueDate: '',
  status: 'Pending',
  recurrence: 'One-time',
  notes: '',
}

const getLocalDate = () => {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

const formatDate = (date) => {
  if (!date) return '—'

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0)

async function billRequest(url, options = {}) {
  const token = localStorage.getItem('lifesyncToken')

  if (!token) {
    throw new Error('Please log in again. Authentication token is missing.')
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong')
  }

  return data
}

function Bills() {
  const [bills, setBills] = useState([])
  const [summary, setSummary] = useState({
    totalBills: 0,
    totalAmount: 0,
    totalPaid: 0,
    totalPending: 0,
    totalOverdue: 0,
  })

  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [filter, setFilter] = useState('All')
  const [viewMode, setViewMode] = useState('cards')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const fetchBills = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await billRequest(API_URL)

      setBills(data.bills || [])
      setSummary(
        data.summary || {
          totalBills: 0,
          totalAmount: 0,
          totalPaid: 0,
          totalPending: 0,
          totalOverdue: 0,
        }
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchBills()
  }, [fetchBills])

  const isOverdue = (bill) =>
    bill.status === 'Pending' &&
    new Date(bill.dueDate).toISOString().slice(0, 10) < getLocalDate()

  const filteredBills = useMemo(() => {
    return bills.filter((bill) => {
      const matchesSearch =
        bill.title?.toLowerCase().includes(search.toLowerCase()) ||
        bill.category?.toLowerCase().includes(search.toLowerCase())

      let matchesFilter = true

      if (filter === 'Pending') {
        matchesFilter = bill.status === 'Pending' && !isOverdue(bill)
      } else if (filter === 'Paid') {
        matchesFilter = bill.status === 'Paid'
      } else if (filter === 'Overdue') {
        matchesFilter = isOverdue(bill)
      }

      return matchesSearch && matchesFilter
    })
  }, [bills, filter, search])

  const openAddForm = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
    setError('')
  }

  const openEditForm = (bill) => {
    setEditingId(bill._id)
    setForm({
      title: bill.title || '',
      category: bill.category || 'Other',
      amount: bill.amount ?? '',
      dueDate: bill.dueDate
        ? new Date(bill.dueDate).toISOString().slice(0, 10)
        : '',
      status: bill.status || 'Pending',
      recurrence: bill.recurrence || 'One-time',
      notes: bill.notes || '',
    })
    setShowForm(true)
    setError('')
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

    if (!form.title.trim() || !form.amount || !form.dueDate) {
      setError('Please fill in all required fields.')
      return
    }

    if (Number(form.amount) <= 0) {
      setError('Amount must be greater than zero.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const payload = {
        ...form,
        title: form.title.trim(),
        amount: Number(form.amount),
        paymentDate:
          form.status === 'Paid' ? new Date().toISOString() : null,
      }

      const url = editingId ? `${API_URL}/${editingId}` : API_URL
      const method = editingId ? 'PUT' : 'POST'

      await billRequest(url, {
        method,
        body: JSON.stringify(payload),
      })

      if (!editingId) window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT))

      closeForm()
      await fetchBills()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (bill) => {
    try {
      setError('')

      await billRequest(`${API_URL}/${bill._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: bill.status === 'Paid' ? 'Pending' : 'Paid',
        }),
      })

      await fetchBills()
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteBill = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this bill?'
    )

    if (!confirmed) return

    try {
      setError('')

      await billRequest(`${API_URL}/${id}`, {
        method: 'DELETE',
      })

      await fetchBills()
    } catch (err) {
      setError(err.message)
    }
  }

  const cardStyle = {
    background: '#FFFFFF',
    border: '1px solid #EEE7DF',
    borderRadius: '14px',
    padding: '20px',
  }

  const buttonStyle = {
    border: 'none',
    borderRadius: '8px',
    padding: '11px 16px',
    background: 'var(--ls-accent)',
    color: '#FFFFFF',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
  }

  const inputStyle = {
    width: '100%',
    padding: '11px 12px',
    border: '1px solid #E5DDD5',
    borderRadius: '8px',
    background: '#FFFFFF',
    fontSize: '14px',
    outlineColor: 'var(--ls-accent)',
    boxSizing: 'border-box',
  }

  const labelStyle = {
    display: 'block',
    marginBottom: '7px',
    fontSize: '13px',
    fontWeight: 600,
    color: '#51453F',
  }

  return (
    <div
      style={{
        padding: 0,
        background: '#FCF9F5',
        minHeight: '100vh',
        color: '#302923',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '26px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '28px', margin: 0, fontWeight: 700 }}>
            Bills
          </h1>
          <p style={{ color: '#81756D', margin: '7px 0 0' }}>
            Keep track of your payments and upcoming bills.
          </p>
        </div>

        <button style={buttonStyle} onClick={openAddForm}>
          <Plus size={18} />
          Add Bill
        </button>
      </div>

      {/* Error */}
      {error && (
        <div
          style={{
            background: '#FFF0ED',
            color: '#A73525',
            border: '1px solid #F2C9C0',
            borderRadius: '9px',
            padding: '12px 15px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            onClick={() => setError('')}
            style={{
              marginLeft: 'auto',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'inherit',
            }}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Summary cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        {[
          {
            title: 'Total Bills',
            value: summary.totalBills,
            icon: Receipt,
            color: 'var(--ls-accent)',
          },
          {
            title: 'Total Amount',
            value: formatCurrency(summary.totalAmount),
            icon: IndianRupee,
            color: '#8062A8',
          },
          {
            title: 'Paid Amount',
            value: formatCurrency(summary.totalPaid),
            icon: CheckCircle2,
            color: '#3B8A65',
          },
          {
            title: 'Pending Amount',
            value: formatCurrency(summary.totalPending),
            icon: Clock,
            color: '#C18A35',
          },
          {
            title: 'Overdue Bills',
            value: summary.totalOverdue,
            icon: AlertCircle,
            color: '#C34E42',
          },
        ].map((item) => {
          const Icon = item.icon

          return (
            <div
              key={item.title}
              style={{
                ...cardStyle,
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
              }}
            >
              <div
                style={{
                  width: '43px',
                  height: '43px',
                  borderRadius: '11px',
                  background: `${item.color}15`,
                  color: item.color,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={21} />
              </div>

              <div>
                <p
                  style={{
                    color: '#81756D',
                    fontSize: '12px',
                    margin: '0 0 6px',
                  }}
                >
                  {item.title}
                </p>
                <h3 style={{ margin: 0, fontSize: '19px' }}>
                  {item.value}
                </h3>
              </div>
            </div>
          )
        })}
      </div>

      {/* Add / Edit form */}
      {showForm && (
        <div
          style={{
            ...cardStyle,
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '19px' }}>
              {editingId ? 'Edit Bill' : 'Add New Bill'}
            </h2>

            <button
              onClick={closeForm}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: '#71645D',
              }}
            >
              <X size={21} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '17px',
              }}
            >
              <div>
                <label style={labelStyle}>Bill Title *</label>
                <input
                  style={inputStyle}
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Electricity Bill"
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Category *</label>
                <select
                  style={inputStyle}
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Amount (₹) *</label>
                <input
                  style={inputStyle}
                  type="number"
                  name="amount"
                  value={form.amount}
                  onChange={handleChange}
                  placeholder="Enter amount"
                  min="0.01"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Due Date *</label>
                <input
                  style={inputStyle}
                  type="date"
                  name="dueDate"
                  value={form.dueDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Status</label>
                <select
                  style={inputStyle}
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Recurrence</label>
                <select
                  style={inputStyle}
                  name="recurrence"
                  value={form.recurrence}
                  onChange={handleChange}
                >
                  {recurrenceOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Notes</label>
                <textarea
                  style={{
                    ...inputStyle,
                    minHeight: '75px',
                    resize: 'vertical',
                  }}
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Additional details (optional)"
                  maxLength={300}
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
                onClick={closeForm}
                style={{
                  ...buttonStyle,
                  background: '#F2ECE6',
                  color: '#574A42',
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                style={{
                  ...buttonStyle,
                  opacity: saving ? 0.7 : 1,
                }}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Bill'
                    : 'Save Bill'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bills list */}
      <div style={cardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '15px',
            marginBottom: '20px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '19px' }}>All Bills</h2>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ position: 'relative' }}>
              <Search
                size={17}
                style={{
                  position: 'absolute',
                  left: '11px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#968980',
                }}
              />
              <input
                style={{
                  ...inputStyle,
                  width: '210px',
                  paddingLeft: '36px',
                }}
                placeholder="Search bills..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <ViewModeToggle value={viewMode} onChange={setViewMode} label="Bills view" />
          </div>
        </div>

        {/* Filters */}
        <div
          style={{
            display: 'flex',
            gap: '9px',
            flexWrap: 'wrap',
            marginBottom: '18px',
          }}
        >
          {['All', 'Pending', 'Paid', 'Overdue'].map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              style={{
                padding: '8px 15px',
                borderRadius: '20px',
                border: `1px solid ${filter === item ? 'var(--ls-accent)' : '#E5DDD5'}`,
                background: filter === item ? 'var(--ls-accent)' : '#FFFFFF',
                color: filter === item ? '#FFFFFF' : '#685B53',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', padding: '35px', color: '#81756D' }}>
            Loading bills...
          </p>
        ) : filteredBills.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '45px 15px',
              color: '#81756D',
            }}
          >
            <Receipt
              size={35}
              style={{ marginBottom: '10px', opacity: 0.6 }}
            />
            <p style={{ margin: 0 }}>
              {search || filter !== 'All'
                ? 'No bills match your search or filter.'
                : 'No bills added yet. Add your first bill to get started.'}
            </p>
          </div>
        ) : (
          <>
          <div className="record-card-grid" style={{ display: viewMode === 'cards' ? 'grid' : 'none' }}>
            {filteredBills.map((bill) => {
              const overdue = isOverdue(bill)
              return (
                <article className="record-card" key={bill._id}>
                  <div className="record-card-head">
                    <div>
                      <h4 className="record-card-title">{bill.title}</h4>
                      <div className="record-card-subtitle">{bill.category}</div>
                    </div>
                    <span className={`record-card-status ${overdue ? 'danger' : bill.status === 'Paid' ? 'success' : 'warning'}`}>
                      {overdue ? 'Overdue' : bill.status}
                    </span>
                  </div>
                  <div className="record-card-value">{formatCurrency(bill.amount)}</div>
                  <div className="record-card-details">
                    <div className="record-card-detail"><span>Due date</span><strong>{formatDate(bill.dueDate)}</strong></div>
                    <div className="record-card-detail"><span>Recurrence</span><strong>{bill.recurrence || 'One-time'}</strong></div>
                    {bill.notes && <div className="record-card-subtitle">{bill.notes}</div>}
                    <div className="record-card-actions">
                      <button type="button" title={bill.status === 'Paid' ? 'Mark as pending' : 'Mark as paid'} onClick={() => toggleStatus(bill)}><CheckCircle2 size={15} /></button>
                      <button type="button" title="Edit bill" onClick={() => openEditForm(bill)}><Pencil size={15} /></button>
                      <button type="button" title="Delete bill" onClick={() => deleteBill(bill._id)}><Trash2 size={15} /></button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
          <div className="record-table-wrap" style={{ display: viewMode === 'table' ? 'block' : 'none' }}>
            <table
              className="record-table"
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: '760px',
                textAlign: 'left',
              }}
            >
              <thead>
                <tr style={{ background: '#FAF6F1' }}>
                  {[
                    'Bill',
                    'Category',
                    'Amount',
                    'Due Date',
                    'Recurrence',
                    'Status',
                    'Actions',
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: '13px 12px',
                        fontSize: '12px',
                        color: '#796B62',
                        fontWeight: 600,
                        borderBottom: '1px solid #EEE7DF',
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredBills.map((bill) => {
                  const overdue = isOverdue(bill)

                  return (
                    <tr key={bill._id}>
                      <td
                        style={{
                          padding: '15px 12px',
                          borderBottom: '1px solid #F0EAE4',
                          fontWeight: 600,
                        }}
                      >
                        {bill.title}
                        {bill.notes && (
                          <div
                            style={{
                              fontSize: '11px',
                              fontWeight: 400,
                              color: '#95877E',
                              marginTop: '4px',
                            }}
                          >
                            {bill.notes}
                          </div>
                        )}
                      </td>

                      <td
                        style={{
                          padding: '15px 12px',
                          borderBottom: '1px solid #F0EAE4',
                          color: '#75675E',
                        }}
                      >
                        {bill.category}
                      </td>

                      <td
                        style={{
                          padding: '15px 12px',
                          borderBottom: '1px solid #F0EAE4',
                          fontWeight: 600,
                        }}
                      >
                        {formatCurrency(bill.amount)}
                      </td>

                      <td
                        style={{
                          padding: '15px 12px',
                          borderBottom: '1px solid #F0EAE4',
                          color: overdue ? '#C34E42' : '#75675E',
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <CalendarDays size={14} />
                          {formatDate(bill.dueDate)}
                        </span>
                      </td>

                      <td
                        style={{
                          padding: '15px 12px',
                          borderBottom: '1px solid #F0EAE4',
                          color: '#75675E',
                        }}
                      >
                        {bill.recurrence}
                      </td>

                      <td
                        style={{
                          padding: '15px 12px',
                          borderBottom: '1px solid #F0EAE4',
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '5px 10px',
                            borderRadius: '20px',
                            fontSize: '11px',
                            fontWeight: 600,
                            background: overdue
                              ? '#FCE7E3'
                              : bill.status === 'Paid'
                                ? '#E6F4EC'
                                : '#FFF3D9',
                            color: overdue
                              ? '#B43F32'
                              : bill.status === 'Paid'
                                ? '#347A55'
                                : '#A47720',
                          }}
                        >
                          {overdue ? 'Overdue' : bill.status}
                        </span>
                      </td>

                      <td
                        style={{
                          padding: '15px 12px',
                          borderBottom: '1px solid #F0EAE4',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                          }}
                        >
                          <button
                            title={
                              bill.status === 'Paid'
                                ? 'Mark as pending'
                                : 'Mark as paid'
                            }
                            onClick={() => toggleStatus(bill)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: '#478765',
                              cursor: 'pointer',
                            }}
                          >
                            <CheckCircle2 size={17} />
                          </button>

                          <button
                            title="Edit bill"
                            onClick={() => openEditForm(bill)}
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
                            title="Delete bill"
                            onClick={() => deleteBill(bill._id)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: '#C34E42',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={17} />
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
    </div>
  )
}

export default Bills
