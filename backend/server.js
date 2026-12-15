
require('dotenv').config()

const express = require('express')
const cors = require('cors')

const connectDB = require('./config/db')
const authRoutes = require('./routes/authRoutes')
const taskRoutes = require('./routes/taskRoutes')
const expenseRoutes = require('./routes/expenseRoutes')
const billRoutes = require('./routes/billRoutes')
const subscriptionRoutes = require('./routes/subscriptionRoutes')
const goalRoutes = require('./routes/goalRoutes')
const analyticsRoutes = require('./routes/analyticsRoutes')
const calendarRoutes = require('./routes/calendarRoutes')
const settingsRoutes = require('./routes/settingsRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const adminRoutes = require('./routes/adminRoutes')
const announcementRoutes = require('./routes/announcementRoutes')
const { startReminderScheduler } = require('./services/reminderService')
const app = express()

const requiredEnvironmentVariables = ['MONGO_URI', 'JWT_SECRET']

for (const variableName of requiredEnvironmentVariables) {
  if (!process.env[variableName]) {
    console.error(`Missing required environment variable: ${variableName}`)
    process.exit(1)
  }
}

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())

app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json({ limit: '1mb' }))

app.get('/', (req, res) => {
  res.json({
    message: 'LifeSync Backend is running successfully!',
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/expenses', expenseRoutes)
app.use('/api/bills', billRoutes)
app.use('/api/subscriptions', subscriptionRoutes)
app.use('/api/goals', goalRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/calendar', calendarRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/announcements', announcementRoutes)

app.use((req, res) => {
  res.status(404).json({
    message: 'API route not found',
  })
})

app.use((error, req, res, next) => {
  console.error('Unhandled API error:', error)
  res.status(error.status || 500).json({
    message: error.message || 'Internal server error',
  })
})
const startServer = async () => {
  try {
    await connectDB()
    startReminderScheduler()

    const PORT = process.env.PORT || 5000

    app.listen(PORT, () => {
      console.log(`LifeSync server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()
