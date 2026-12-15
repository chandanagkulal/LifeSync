const test = require('node:test')
const assert = require('node:assert/strict')
const User = require('../models/User')
const { requireAdmin } = require('../middleware/authMiddleware')

const runGuard = (user) => {
  const req = { user }
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this },
    json(body) { this.body = body; return this },
  }
  let continued = false
  requireAdmin(req, res, () => { continued = true })
  return { res, continued }
}

test('new accounts default to a normal active user with independent appearance defaults', () => {
  const user = new User({ name: 'Example User', email: 'example@example.com', password: 'hashed-password' })
  assert.equal(user.role, 'user')
  assert.equal(user.isActive, true)
  assert.equal(user.preferences.theme, 'Light')
  assert.equal(user.preferences.accentColor, 'Terracotta')
  assert.equal(user.preferences.layout, 'Comfortable')
  assert.equal(user.preferences.sidebarMode, 'Expanded')
  assert.equal(user.preferences.fontSize, 'Medium')
})

test('admin role guard denies missing and normal user roles', () => {
  for (const user of [undefined, { role: 'user' }]) {
    const { res, continued } = runGuard(user)
    assert.equal(res.statusCode, 403)
    assert.equal(continued, false)
  }
})

test('admin role guard passes only an admin user', () => {
  const { res, continued } = runGuard({ role: 'admin' })
  assert.equal(res.statusCode, 200)
  assert.equal(continued, true)
})
