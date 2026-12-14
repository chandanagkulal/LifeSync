
import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react'
import { API_URL as SERVER_URL, NOTIFICATIONS_UPDATED_EVENT } from '../services/api'

const API_URL = `${SERVER_URL}/api/tasks`

// Common function for communicating with the backend
async function taskApiRequest(url, options = {}) {
  const token = localStorage.getItem('lifesyncToken')

  if (!token) {
    throw new Error('Please log in again. Authentication token not found.')
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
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

// Convert MongoDB date into HTML date input format
function formatDate(date) {
  if (!date) return ''
  return String(date).slice(0, 10)
}

function Tasks() {
  const [tasks, setTasks] = useState([])

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    title: '',
    category: 'Personal',
    dueDate: '',
    priority: 'Medium',
  })

  // Fetch tasks from MongoDB
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await taskApiRequest(API_URL)

      setTasks(data.tasks || [])
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // Load tasks when the page opens
  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  // Handle form input changes
  function handleChange(event) {
    const { name, value } = event.target

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }))
  }

  // Reset form
  function resetForm() {
    setFormData({
      title: '',
      category: 'Personal',
      dueDate: '',
      priority: 'Medium',
    })

    setEditingId(null)
    setShowForm(false)
  }

  // Open add task form
  function openAddForm() {
    setError('')
    setFormData({
      title: '',
      category: 'Personal',
      dueDate: '',
      priority: 'Medium',
    })

    setEditingId(null)
    setShowForm(true)
  }

  // Create or update a task
  async function handleSubmit(event) {
    event.preventDefault()

    if (!formData.title.trim() || !formData.dueDate) {
      setError('Please enter a task title and due date.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const isEditing = editingId !== null

      const url = isEditing
        ? `${API_URL}/${editingId}`
        : API_URL

      await taskApiRequest(url, {
        method: isEditing ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...formData,
          title: formData.title.trim(),
        }),
      })

      if (!isEditing) window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT))

      resetForm()
      await fetchTasks()
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  // Open form with existing task details
  function handleEdit(task) {
    setError('')

    setEditingId(task._id)

    setFormData({
      title: task.title,
      category: task.category,
      dueDate: formatDate(task.dueDate),
      priority: task.priority,
    })

    setShowForm(true)
  }

  // Delete a task from MongoDB
  async function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this task?'
    )

    if (!confirmed) return

    try {
      setError('')

      await taskApiRequest(`${API_URL}/${id}`, {
        method: 'DELETE',
      })

      setTasks((previousTasks) =>
        previousTasks.filter((task) => task._id !== id)
      )
    } catch (error) {
      setError(error.message)
    }
  }

  // Complete or reopen a task
  async function toggleStatus(task) {
    const newStatus =
      task.status === 'Completed' ? 'Pending' : 'Completed'

    try {
      setError('')

      await taskApiRequest(`${API_URL}/${task._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: newStatus,
        }),
      })

      setTasks((previousTasks) =>
        previousTasks.map((item) =>
          item._id === task._id
            ? { ...item, status: newStatus }
            : item
        )
      )
    } catch (error) {
      setError(error.message)
    }
  }

  // Calculate task statistics
  const completedCount = tasks.filter(
    (task) => task.status === 'Completed'
  ).length

  const pendingCount = tasks.filter(
    (task) => task.status === 'Pending'
  ).length

  return (
    <div className="tasks-page">

      {/* Page Header */}
      <div className="tasks-header">
        <div>
          <h1>Tasks</h1>
          <p>Organize your work and stay productive.</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add Task
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            marginBottom: '20px',
            borderRadius: '8px',
            background: '#fff0ed',
            color: '#9f402d',
            border: '1px solid #f2c9c0',
          }}
        >
          {error}
        </div>
      )}

      {/* Task Statistics */}
      <div className="tasks-stats">
        <div className="tasks-stat-card">
          <span>Total Tasks</span>
          <h2>{tasks.length}</h2>
        </div>

        <div className="tasks-stat-card">
          <span>Completed</span>
          <h2>{completedCount}</h2>
        </div>

        <div className="tasks-stat-card">
          <span>Pending</span>
          <h2>{pendingCount}</h2>
        </div>
      </div>

      {/* Add and Edit Form */}
      {showForm && (
        <div className="task-form-card">
          <div className="task-form-heading">
            <h3>
              {editingId !== null ? 'Edit Task' : 'Add New Task'}
            </h3>

            <button
              type="button"
              className="close-form-button"
              onClick={resetForm}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="task-form-grid">

              <div className="task-form-group">
                <label htmlFor="task-title">Task Title</label>
                <input
                  id="task-title"
                  type="text"
                  name="title"
                  placeholder="Enter task title"
                  value={formData.title}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />
              </div>

              <div className="task-form-group">
                <label htmlFor="task-category">Category</label>
                <select
                  id="task-category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                >
                  <option value="Personal">Personal</option>
                  <option value="Work">Work</option>
                  <option value="Learning">Learning</option>
                  <option value="Health">Health</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="task-form-group">
                <label htmlFor="task-date">Due Date</label>
                <input
                  id="task-date"
                  type="date"
                  name="dueDate"
                  value={formData.dueDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="task-form-group">
                <label htmlFor="task-priority">Priority</label>
                <select
                  id="task-priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

            </div>

            <div className="task-form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Save Changes'
                    : 'Add Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tasks Table */}
      <div className="tasks-table-card">
        <div className="tasks-table-heading">
          <h3>All Tasks</h3>
          <span>{tasks.length} tasks</span>
        </div>

        {loading ? (
          <p className="empty-message">Loading your tasks...</p>
        ) : tasks.length > 0 ? (
          <div className="table-scroll">
            <table className="module-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Category</th>
                  <th>Due Date</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {tasks.map((task) => (
                  <tr key={task._id}>
                    <td>{task.title}</td>
                    <td>{task.category}</td>
                    <td>{formatDate(task.dueDate)}</td>

                    <td>
                      <span
                        className={`task-priority ${task.priority.toLowerCase()}`}
                      >
                        {task.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`status-label ${task.status
                          .toLowerCase()
                          .replaceAll(' ', '-')}`}
                      >
                        {task.status}
                      </span>
                    </td>

                    <td>
                      <div className="task-actions">
                        <button
                          type="button"
                          title="Edit task"
                          onClick={() => handleEdit(task)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title="Complete or reopen task"
                          onClick={() => toggleStatus(task)}
                        >
                          <Check size={17} />
                        </button>

                        <button
                          type="button"
                          title="Delete task"
                          onClick={() => handleDelete(task._id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-message">
            No tasks available. Add your first task!
          </p>
        )}
      </div>

    </div>
  )
}

export default Tasks
