const test = require('node:test')
const assert = require('node:assert/strict')
const {
  createReminder,
  getReminderWindow,
} = require('../services/reminderService')

test('reminder window starts today and ends 24 hours from now', () => {
  const now = new Date('2026-12-11T12:30:00.000Z')
  const { start, end } = getReminderWindow(now)
  const expectedStart = new Date(now)
  expectedStart.setHours(0, 0, 0, 0)

  assert.equal(start.getTime(), expectedStart.getTime())
  assert.equal(end.getTime() - now.getTime(), 24 * 60 * 60 * 1000)
})

test('reminders have a stable key and respect the email preference', () => {
  const user = {
    _id: 'user-id',
    preferences: { emailNotifications: true },
  }
  const record = { _id: 'task-id' }
  const dueDate = new Date('2026-12-12T00:00:00.000Z')
  const reminder = createReminder({
    user,
    sourceType: 'task',
    record,
    dueDate,
    title: 'Task due soon',
    message: 'Task is due soon.',
    targetPath: '/tasks',
  })

  assert.equal(reminder.reminderKey, `task:task-id:${dueDate.toISOString()}`)
  assert.equal(reminder.emailStatus, 'pending')
  assert.equal(
    createReminder({
      user: { ...user, preferences: { emailNotifications: false } },
      sourceType: 'task',
      record,
      dueDate,
      title: 'Task due soon',
      message: 'Task is due soon.',
      targetPath: '/tasks',
    }).emailStatus,
    'disabled'
  )
})
