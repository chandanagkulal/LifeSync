const cron = require('node-cron')
const nodemailer = require('nodemailer')
const Bill = require('../models/Bill')
const CalendarEvent = require('../models/CalendarEvent')
const Notification = require('../models/Notification')
const Subscription = require('../models/Subscription')
const Task = require('../models/Task')
const User = require('../models/User')

const REMINDER_SCHEDULE = '0 * * * *'
const ONE_HOUR_MS = 60 * 60 * 1000
const ONE_DAY_MS = 24 * 60 * 60 * 1000

let isRunning = false
let smtpWarningLogged = false
let smtpTransport

const getReminderWindow = (now) => {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)

  const end = new Date(now.getTime() + ONE_DAY_MS)

  return { start, end }
}

const createSmtpTransport = () => {
  const { EMAIL_USER, EMAIL_PASS } = process.env

  if (!EMAIL_USER || !EMAIL_PASS) {
    return null
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  })
}

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }

    return entities[character]
  })

const createReminder = ({
  user,
  sourceType,
  record,
  dueDate,
  title,
  message,
  targetPath,
}) => ({
  user: user._id,
  sourceType,
  sourceId: String(record._id),
  title,
  message,
  dueDate,
  targetPath,
  reminderKey: `${sourceType}:${record._id}:${dueDate.toISOString()}`,
  emailStatus: user.preferences?.emailNotifications ? 'pending' : 'disabled',
})

const getUserReminders = async (user, now, window) => {
  const [tasks, bills, subscriptions, calendarEvents] = await Promise.all([
    Task.find({
      user: user._id,
      status: { $ne: 'Completed' },
      dueDate: { $gte: window.start, $lt: window.end },
    }).lean(),
    Bill.find({
      user: user._id,
      status: 'Pending',
      dueDate: { $gte: window.start, $lt: window.end },
    }).lean(),
    Subscription.find({
      user: user._id,
      status: 'Active',
      nextBillingDate: { $gte: window.start, $lt: window.end },
    }).lean(),
    CalendarEvent.find({
      user: user._id,
      startDate: { $gte: window.start, $lt: window.end },
    }).lean(),
  ])

  const reminders = [
    ...tasks.map((task) =>
      createReminder({
        user,
        sourceType: 'task',
        record: task,
        dueDate: task.dueDate,
        title: 'Task due soon',
        message: `"${task.title}" is due soon.`,
        targetPath: '/tasks',
      })
    ),
    ...bills.map((bill) =>
      createReminder({
        user,
        sourceType: 'bill',
        record: bill,
        dueDate: bill.dueDate,
        title: 'Bill due soon',
        message: `"${bill.title}" is due soon.`,
        targetPath: '/bills',
      })
    ),
    ...subscriptions.map((subscription) =>
      createReminder({
        user,
        sourceType: 'subscription',
        record: subscription,
        dueDate: subscription.nextBillingDate,
        title: 'Subscription renewal coming up',
        message: `"${subscription.name}" renews soon.`,
        targetPath: '/subscriptions',
      })
    ),
    ...calendarEvents
      .filter(
        (event) =>
          event.allDay ||
          (event.startDate >= now &&
            event.startDate <= new Date(now.getTime() + ONE_DAY_MS))
      )
      .map((event) =>
        createReminder({
          user,
          sourceType: 'calendar',
          record: event,
          dueDate: event.startDate,
          title: 'Calendar event coming up',
          message: `"${event.title}" starts soon.`,
          targetPath: '/calendar',
        })
      ),
  ]

  return reminders
}

const sendReminderEmail = async (transport, user, notifications) => {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/$/, '')

  const text = notifications
    .map(
      (notification) =>
        `${notification.title}: ${notification.message} (${new Date(
          notification.dueDate
        ).toLocaleString()})\n${frontendUrl}${notification.targetPath}`
    )
    .join('\n\n')

  const htmlItems = notifications
    .map(
      (notification) => `
        <li>
          <strong>${escapeHtml(notification.title)}</strong>
          <p>${escapeHtml(notification.message)}</p>
          <p>Due: ${escapeHtml(
            new Date(notification.dueDate).toLocaleString()
          )}</p>
          <a href="${escapeHtml(
            `${frontendUrl}${notification.targetPath}`
          )}">Open LifeSync</a>
        </li>`
    )
    .join('')

  await transport.sendMail({
    from: process.env.EMAIL_USER,
    to: user.email,
    subject: `LifeSync reminders (${notifications.length})`,
    text,
    html: `<h2>Your upcoming LifeSync reminders</h2><ul>${htmlItems}</ul>`,
  })
}

const createImmediateReminder = async ({ userId, sourceType, record }) => {
  const user = await User.findById(userId)
    .select('email preferences')
    .lean()
  if (!user || user.preferences?.reminders === false) return

  const sourceDetails = {
    task: {
      dueDate: record.dueDate,
      title: 'Task added',
      message: `"${record.title}" was added to your tasks.`,
      emailTitle: 'Task due soon',
      emailMessage: `Reminder: "${record.title}" is due soon.`,
      targetPath: '/tasks',
    },
    bill: {
      dueDate: record.dueDate,
      title: 'Bill added',
      message: `"${record.title}" was added to your bills.`,
      emailTitle: 'Bill due soon',
      emailMessage: `Reminder: "${record.title}" is due soon.`,
      targetPath: '/bills',
    },
    subscription: {
      dueDate: record.nextBillingDate,
      title: 'Subscription added',
      message: `"${record.name}" was added to your subscriptions.`,
      emailTitle: 'Subscription renewal coming up',
      emailMessage: `Reminder: "${record.name}" renews soon.`,
      targetPath: '/subscriptions',
    },
    calendar: {
      dueDate: record.startDate,
      title: 'Calendar event added',
      message: `"${record.title}" was added to your calendar.`,
      emailTitle: 'Calendar event coming up',
      emailMessage: `Reminder: "${record.title}" starts soon.`,
      targetPath: '/calendar',
    },
  }
  const details = sourceDetails[sourceType]
  if (!details?.dueDate) return

  const dueDate = new Date(details.dueDate)
  const reminderKey = `${sourceType}:${record._id}:${dueDate.toISOString()}:created`
  const emailEnabled = Boolean(user.preferences?.emailNotifications)
  const reminder = {
    user: userId,
    sourceType,
    sourceId: String(record._id),
    title: details.title,
    message: details.message,
    dueDate,
    targetPath: details.targetPath,
    reminderKey,
    emailStatus: emailEnabled ? 'pending' : 'disabled',
  }

  await Notification.updateOne(
    { user: userId, reminderKey },
    { $setOnInsert: reminder },
    { upsert: true }
  )

  if (!emailEnabled) return

  const notification = await Notification.findOne({ user: userId, reminderKey })
  if (!notification || !['pending', 'failed', 'not-configured'].includes(notification.emailStatus)) return

  if (!smtpTransport) {
    try {
      smtpTransport = createSmtpTransport()
    } catch (error) {
      console.error('Invalid SMTP configuration; email reminder skipped:', error.message)
    }
  }

  if (!smtpTransport) {
    await Notification.updateOne(
      { _id: notification._id, emailStatus: { $ne: 'sent' } },
      { $set: { emailStatus: 'not-configured' } }
    )
    return
  }

  const claimed = await Notification.findOneAndUpdate(
    { _id: notification._id, emailStatus: { $in: ['pending', 'failed', 'not-configured'] } },
    { $set: { emailStatus: 'sending', emailLastAttemptAt: new Date() } },
    { new: true }
  )
  if (!claimed) return

  sendReminderEmail(smtpTransport, user, [{
    ...claimed.toObject(),
    title: details.emailTitle,
    message: details.emailMessage,
  }])
    .then(() =>
      Notification.updateOne(
        { _id: claimed._id },
        { $set: { emailStatus: 'sent' }, $inc: { emailAttempts: 1 } }
      )
    )
    .catch(async (error) => {
      console.error(`Unable to send reminder email to ${user.email}:`, error.message)
      await Notification.updateOne(
        { _id: claimed._id },
        { $set: { emailStatus: 'failed' }, $inc: { emailAttempts: 1 } }
      )
    })
    .catch((error) => console.error('Unable to update reminder email status:', error.message))
}

const processUserReminders = async (user, transport, now, window) => {
  const reminders = await getUserReminders(user, now, window)

  if (reminders.length > 0) {
    await Notification.bulkWrite(
      reminders.map((reminder) => ({
        updateOne: {
          filter: {
            user: user._id,
            reminderKey: reminder.reminderKey,
          },
          update: { $setOnInsert: reminder },
          upsert: true,
        },
      })),
      { ordered: false }
    )
  }

  if (!user.preferences?.emailNotifications) {
    await Notification.updateMany(
      {
        user: user._id,
        dueDate: { $gte: window.start, $lt: window.end },
        emailStatus: { $in: ['pending', 'failed', 'not-configured'] },
      },
      { $set: { emailStatus: 'disabled' } }
    )
    return
  }

  await Notification.updateMany(
    {
      user: user._id,
      dueDate: { $gte: window.start, $lt: window.end },
      emailStatus: 'disabled',
    },
    {
      $set: { emailStatus: 'pending', emailLastAttemptAt: null },
    }
  )

  const emailNotifications = await Notification.find({
    user: user._id,
    dueDate: { $gte: window.start, $lt: window.end },
    emailStatus: { $in: ['pending', 'failed', 'not-configured'] },
    $or: [
      { emailLastAttemptAt: null },
      { emailLastAttemptAt: { $lte: new Date(now.getTime() - ONE_HOUR_MS) } },
    ],
  }).sort({ dueDate: 1 })

  if (emailNotifications.length === 0) return

  if (!transport) {
    if (!smtpWarningLogged) {
      console.warn(
        'SMTP is not configured; email reminders will remain available in the app only.'
      )
      smtpWarningLogged = true
    }

    await Notification.updateMany(
      {
        _id: { $in: emailNotifications.map((notification) => notification._id) },
      },
      { $set: { emailStatus: 'not-configured' } }
    )
    return
  }

  const attemptedAt = new Date()

  try {
    await sendReminderEmail(transport, user, emailNotifications)
    await Notification.updateMany(
      {
        _id: { $in: emailNotifications.map((notification) => notification._id) },
      },
      {
        $set: { emailStatus: 'sent', emailLastAttemptAt: attemptedAt },
        $inc: { emailAttempts: 1 },
      }
    )
  } catch (error) {
    console.error(
      `Unable to send reminder email to ${user.email}:`,
      error.message
    )
    await Notification.updateMany(
      {
        _id: { $in: emailNotifications.map((notification) => notification._id) },
      },
      {
        $set: { emailStatus: 'failed', emailLastAttemptAt: attemptedAt },
        $inc: { emailAttempts: 1 },
      }
    )
  }
}

const runReminderCheck = async (transport) => {
  if (isRunning) return
  isRunning = true

  try {
    const now = new Date()
    const window = getReminderWindow(now)
    const users = await User.find({ 'preferences.reminders': { $ne: false } })
      .select('email preferences')
      .lean()

    for (const user of users) {
      try {
        await processUserReminders(user, transport, now, window)
      } catch (error) {
        console.error(
          `Unable to process reminders for ${user.email}:`,
          error.message
        )
      }
    }
  } finally {
    isRunning = false
  }
}

const startReminderScheduler = () => {
  try {
    smtpTransport = createSmtpTransport()
  } catch (error) {
    console.error('Invalid SMTP configuration; email reminders are disabled:', error.message)
  }

  if (smtpTransport) {
    smtpTransport.verify().catch((error) => {
      console.error('SMTP connection verification failed:', error.message)
    })
  }

  const run = () =>
    runReminderCheck(smtpTransport).catch((error) => {
      console.error('Reminder check failed:', error.message)
    })

  run()
  cron.schedule(REMINDER_SCHEDULE, run)
}

module.exports = {
  startReminderScheduler,
  getReminderWindow,
  createReminder,
  createImmediateReminder,
}
