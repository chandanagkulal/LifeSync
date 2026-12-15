
import { useCallback, useEffect, useState } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Target,
  Trophy,
  TrendingUp,
  Clock,
  CalendarDays,
  AlertCircle,
} from 'lucide-react'
import { API_URL as SERVER_URL } from '../services/api'
import ViewModeToggle from '../components/ViewModeToggle'

const API_URL = `${SERVER_URL}/api/goals`

const emptyForm = {
  title: '',
  description: '',
  category: 'Personal',
  priority: 'Medium',
  targetDate: '',
  progress: 0,
  status: 'Not Started',
}

const categories = [
  'Personal',
  'Career',
  'Education',
  'Health',
  'Finance',
  'Learning',
  'Other',
]

const formatDate = (date) => {
  if (!date) return '-'

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

async function goalRequest(url, options = {}) {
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

export default function Goals() {
  const [goals, setGoals] = useState([])

  const [summary, setSummary] = useState({
    totalGoals: 0,
    completedGoals: 0,
    inProgressGoals: 0,
    overdueGoals: 0,
    averageProgress: 0,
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

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await goalRequest(API_URL)

      setGoals(data.goals || [])
      setSummary(data.summary || {
        totalGoals: 0,
        completedGoals: 0,
        inProgressGoals: 0,
        overdueGoals: 0,
        averageProgress: 0,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchGoals()
  }, [fetchGoals])

  const openAddForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(true)
  }

  const openEditForm = (goal) => {
    setForm({
      title: goal.title || '',
      description: goal.description || '',
      category: goal.category || 'Personal',
      priority: goal.priority || 'Medium',
      targetDate: String(goal.targetDate).slice(0, 10),
      progress: goal.progress ?? 0,
      status: goal.status || 'Not Started',
    })

    setEditingId(goal._id)
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      }

      if (name === 'progress') {
        const progress = Number(value)

        if (progress === 100) {
          updated.status = 'Completed'
        } else if (progress > 0) {
          updated.status = 'In Progress'
        } else {
          updated.status = 'Not Started'
        }
      }

      if (name === 'status') {
        if (value === 'Completed') {
          updated.progress = 100
        } else if (previous.status === 'Completed') {
          updated.progress = 0
        }
      }

      return updated
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      const payload = {
        ...form,
        progress: Number(form.progress),
      }

      if (editingId) {
        await goalRequest(`${API_URL}/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
      } else {
        await goalRequest(API_URL, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }

      closeForm()
      await fetchGoals()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this goal?')) {
      return
    }

    try {
      setError('')

      await goalRequest(`${API_URL}/${id}`, {
        method: 'DELETE',
      })

      await fetchGoals()
    } catch (err) {
      setError(err.message)
    }
  }

  const filteredGoals = goals.filter((goal) => {
    const matchesSearch =
      goal.title.toLowerCase().includes(search.toLowerCase()) ||
      goal.category.toLowerCase().includes(search.toLowerCase())

    const matchesFilter =
      filter === 'All' || goal.status === filter

    return matchesSearch && matchesFilter
  })

  const isOverdue = (goal) => {
    if (goal.status === 'Completed') return false

    const target = new Date(goal.targetDate)
    const today = new Date()

    target.setHours(0, 0, 0, 0)
    today.setHours(0, 0, 0, 0)

    return target < today
  }

  const statusStyle = {
    'Not Started': {
      background: '#f1eee9',
      color: '#665a51',
    },
    'In Progress': {
      background: '#fff3df',
      color: '#94640d',
    },
    Completed: {
      background: '#e8f5eb',
      color: '#28743c',
    },
  }

  const priorityColor = {
    High: '#b33b30',
    Medium: '#b47a1b',
    Low: '#39834d',
  }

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

    primaryButton: {
      background: 'var(--ls-accent)',
      color: '#fff',
      border: 'none',
      borderRadius: '9px',
      padding: '11px 17px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      cursor: 'pointer',
      fontWeight: 700,
      fontSize: '13px',
    },

    stats: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
      gap: '16px',
      marginBottom: '25px',
    },

    statCard: {
      background: '#fff',
      border: '1px solid #eee7df',
      borderRadius: '13px',
      padding: '19px',
      boxShadow: '0 3px 12px rgba(65, 42, 30, 0.025)',
    },

    statLabel: {
      color: '#82766f',
      fontSize: '12px',
      margin: 0,
    },

    statValue: {
      fontSize: '25px',
      fontWeight: 800,
      margin: '9px 0 0',
    },

    toolbar: {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '12px',
      marginBottom: '22px',
    },

    searchBox: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      background: '#fff',
      border: '1px solid #eee7df',
      borderRadius: '9px',
      padding: '0 13px',
      width: '100%',
      maxWidth: '330px',
      boxSizing: 'border-box',
    },

    searchInput: {
      border: 'none',
      outline: 'none',
      padding: '11px 0',
      width: '100%',
      fontSize: '13px',
      background: 'transparent',
    },

    select: {
      border: '1px solid #eee7df',
      borderRadius: '9px',
      padding: '11px 13px',
      background: '#fff',
      color: '#342b27',
      outline: 'none',
      fontSize: '13px',
    },

    refreshButton: {
      border: '1px solid #eee7df',
      background: '#fff',
      borderRadius: '9px',
      padding: '10px 14px',
      cursor: 'pointer',
      color: '#51443d',
      display: 'flex',
      alignItems: 'center',
      gap: '7px',
      fontSize: '13px',
      fontWeight: 600,
    },

    goalGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 340px))',
      gap: '20px',
      justifyContent: 'start',
      alignItems: 'start',
    },

    goalCard: {
      background: '#fff',
      border: '1px solid #eee7df',
      borderRadius: '14px',
      padding: '20px',
      width: '100%',
      boxSizing: 'border-box',
      boxShadow: '0 3px 12px rgba(65, 42, 30, 0.035)',
      transition: 'box-shadow 0.2s ease',
    },

    iconButton: {
      border: '1px solid #eee7df',
      background: '#fff',
      borderRadius: '7px',
      padding: '7px',
      cursor: 'pointer',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
    },

    badge: {
      display: 'inline-block',
      padding: '5px 9px',
      borderRadius: '20px',
      fontSize: '10px',
      fontWeight: 700,
    },

    progressTrack: {
      height: '8px',
      background: '#f0e9e3',
      borderRadius: '20px',
      overflow: 'hidden',
      marginTop: '10px',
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

    field: {
      display: 'flex',
      flexDirection: 'column',
      gap: '7px',
      fontSize: '12px',
      fontWeight: 700,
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
    },

    modal: {
      background: '#fff',
      borderRadius: '15px',
      padding: '25px',
      width: '100%',
      maxWidth: '620px',
      maxHeight: '90vh',
      overflowY: 'auto',
      boxSizing: 'border-box',
    },

    formGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
      gap: '15px',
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
      fontSize: '12px',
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

    empty: {
      background: '#fff',
      border: '1px solid #eee7df',
      borderRadius: '13px',
      padding: '45px 20px',
      textAlign: 'center',
      color: '#82766f',
    },
  }

  const statItems = [
    {
      label: 'Total Goals',
      value: summary.totalGoals,
      icon: <Target size={19} color="var(--ls-accent)" />,
    },
    {
      label: 'Completed Goals',
      value: summary.completedGoals,
      icon: <Trophy size={19} color="#39834d" />,
    },
    {
      label: 'Average Progress',
      value: `${summary.averageProgress}%`,
      icon: <TrendingUp size={19} color="#5275a5" />,
    },
    {
      label: 'Overdue Goals',
      value: summary.overdueGoals,
      icon: <Clock size={19} color="#b33b30" />,
    },
  ]

  return (
    <div style={styles.page}>
      {/* Page heading */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>Goals</h1>
          <p style={styles.subtitle}>
            Set meaningful goals and track your progress.
          </p>
        </div>

        <button style={styles.primaryButton} onClick={openAddForm}>
          <Plus size={17} />
          Add Goal
        </button>
      </div>

      {error && (
        <div style={styles.error}>
          <AlertCircle
            size={16}
            style={{ verticalAlign: 'middle', marginRight: 7 }}
          />
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div style={styles.stats}>
        {statItems.map((item) => (
          <div style={styles.statCard} key={item.label}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <p style={styles.statLabel}>{item.label}</p>
              {item.icon}
            </div>

            <p style={styles.statValue}>{item.value}</p>
          </div>
        ))}
      </div>

      {/* Goals section */}
      <div style={styles.card}>
        <div style={styles.toolbar}>
          <div style={styles.searchBox}>
            <Search size={17} color="#82766f" />

            <input
              style={styles.searchInput}
              placeholder="Search goals..."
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
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <ViewModeToggle value={viewMode} onChange={setViewMode} label="Goals view" />
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', padding: '35px', color: '#82766f' }}>
            Loading goals...
          </p>
        ) : filteredGoals.length === 0 ? (
          <div style={styles.empty}>
            <Target size={32} color="#b9a99d" />
            <h3 style={{ color: '#342b27', marginBottom: '7px' }}>
              No goals found
            </h3>
            <p style={{ fontSize: '13px', margin: 0 }}>
              Add a goal or change your search and filter.
            </p>
          </div>
        ) : (
          <>
          <div style={{ ...styles.goalGrid, display: viewMode === 'cards' ? 'grid' : 'none' }}>
            {filteredGoals.map((goal) => {
              const overdue = isOverdue(goal)

              return (
                <div className="record-card goal-record-card" key={goal._id}>
                  {/* Card heading */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '10px',
                  }}>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{
                        fontSize: '16px',
                        margin: '0 0 7px',
                        fontWeight: 800,
                        overflowWrap: 'anywhere',
                      }}>
                        {goal.title}
                      </h3>

                      <span style={{
                        color: '#82766f',
                        fontSize: '11px',
                      }}>
                        {goal.category}
                      </span>
                    </div>

                    <div style={{
                      display: 'flex',
                      gap: '6px',
                      flexShrink: 0,
                    }}>
                      <button
                        style={styles.iconButton}
                        title="Edit goal"
                        onClick={() => openEditForm(goal)}
                      >
                        <Pencil size={14} color="var(--ls-accent)" />
                      </button>

                      <button
                        style={styles.iconButton}
                        title="Delete goal"
                        onClick={() => handleDelete(goal._id)}
                      >
                        <Trash2 size={14} color="#b33b30" />
                      </button>
                    </div>
                  </div>

                  {goal.description && (
                    <p style={{
                      color: '#82766f',
                      fontSize: '12px',
                      lineHeight: 1.6,
                      margin: '14px 0',
                    }}>
                      {goal.description}
                    </p>
                  )}

                  {/* Status and priority */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    margin: '17px 0',
                  }}>
                    <span style={{
                      ...styles.badge,
                      ...(statusStyle[goal.status] || statusStyle['Not Started']),
                    }}>
                      {goal.status}
                    </span>

                    <span style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: priorityColor[goal.priority] || '#82766f',
                    }}>
                      {goal.priority} Priority
                    </span>
                  </div>

                  {/* Only ONE progress display */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}>
                    <span>Progress</span>
                    <span>{goal.progress}%</span>
                  </div>

                  <div style={styles.progressTrack}>
                    <div style={{
                      height: '100%',
                      width: `${goal.progress}%`,
                      background: goal.status === 'Completed'
                        ? '#39834d'
                        : 'var(--ls-accent)',
                      borderRadius: '20px',
                      transition: 'width 0.3s ease',
                    }} />
                  </div>

                  {/* Target date */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    marginTop: '17px',
                    paddingTop: '13px',
                    borderTop: '1px solid #f1ece7',
                    color: overdue ? '#b33b30' : '#82766f',
                    fontSize: '11px',
                  }}>
                    <CalendarDays size={14} />

                    <span>
                      Target: {formatDate(goal.targetDate)}
                      {overdue ? ' · Overdue' : ''}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="record-table-wrap" style={{ display: viewMode === 'table' ? 'block' : 'none' }}>
            <table className="record-table">
              <thead><tr><th>Goal</th><th>Category</th><th>Target date</th><th>Priority</th><th>Progress</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredGoals.map((goal) => (
                  <tr key={goal._id}>
                    <td><strong>{goal.title}</strong>{goal.description && <div className="record-card-subtitle">{goal.description}</div>}</td>
                    <td>{goal.category}</td><td>{formatDate(goal.targetDate)}</td><td>{goal.priority}</td>
                    <td>{goal.progress}%</td><td><span className={`record-card-status ${goal.status === 'Completed' ? 'success' : goal.status === 'In Progress' ? 'warning' : ''}`}>{goal.status}</span></td>
                    <td><div className="record-card-actions"><button type="button" title="Edit goal" onClick={() => openEditForm(goal)}><Pencil size={15} /></button><button type="button" title="Delete goal" onClick={() => handleDelete(goal._id)}><Trash2 size={15} /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Add/Edit Goal Modal */}
      {showForm && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '22px',
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '21px' }}>
                  {editingId ? 'Edit Goal' : 'Create Goal'}
                </h2>

                <p style={{
                  color: '#82766f',
                  fontSize: '12px',
                  marginBottom: 0,
                }}>
                  Set your goal and track how far you've progressed.
                </p>
              </div>

              <button
                style={styles.iconButton}
                type="button"
                onClick={closeForm}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={styles.formGrid}>
                <label style={{
                  ...styles.field,
                  gridColumn: '1 / -1',
                }}>
                  Goal Title *
                  <input
                    style={styles.input}
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="e.g. Learn React"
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
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={styles.field}>
                  Target Date *
                  <input
                    style={styles.input}
                    type="date"
                    name="targetDate"
                    value={form.targetDate}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label style={styles.field}>
                  Priority
                  <select
                    style={styles.input}
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </label>

                <label style={styles.field}>
                  Progress (%)
                  <input
                    style={styles.input}
                    type="number"
                    name="progress"
                    value={form.progress}
                    onChange={handleChange}
                    min="0"
                    max="100"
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
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </label>

                <label style={{
                  ...styles.field,
                  gridColumn: '1 / -1',
                }}>
                  Description
                  <textarea
                    style={{
                      ...styles.input,
                      minHeight: '85px',
                      resize: 'vertical',
                    }}
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Describe what you want to achieve..."
                    maxLength={500}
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
                      ? 'Update Goal'
                      : 'Save Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
