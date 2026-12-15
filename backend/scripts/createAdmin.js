require('dotenv').config()

const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const User = require('../models/User')

const readHidden = (prompt) => new Promise((resolve, reject) => {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    reject(new Error('Run this command in an interactive terminal so the password can be entered privately.'))
    return
  }

  process.stdout.write(prompt)
  let value = ''
  const finish = (error) => {
    process.stdin.setRawMode(false)
    process.stdin.pause()
    process.stdin.removeListener('data', onData)
    process.stdout.write('\n')
    if (error) reject(error)
    else resolve(value)
  }

  const onData = (chunk) => {
    for (const character of chunk.toString('utf8')) {
      if (character === '\u0003') {
        finish(new Error('Admin creation cancelled.'))
        return
      }
      if (character === '\r' || character === '\n') {
        finish()
        return
      }
      if (character === '\u0008' || character === '\u007f') {
        value = value.slice(0, -1)
        continue
      }
      value += character
    }
  }

  process.stdin.setRawMode(true)
  process.stdin.setEncoding('utf8')
  process.stdin.resume()
  process.stdin.on('data', onData)
})

const createAdmin = async () => {
  const email = process.argv[2]?.trim().toLowerCase()
  const name = (process.argv[3] || 'LifeSync Admin').trim()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Usage: npm run admin:create -- admin@example.com [display name]')
  }
  if (name.length < 2 || name.length > 50) {
    throw new Error('Admin name must contain 2 to 50 characters.')
  }
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required in backend/.env')

  await mongoose.connect(process.env.MONGO_URI)
  const existingUser = await User.findOne({ email }).select('_id')
  if (existingUser) {
    throw new Error('An account with that email already exists. Use admin:promote to grant it the admin role without changing its password.')
  }

  const password = await readHidden('Admin password (input is hidden): ')
  const confirmation = await readHidden('Confirm admin password: ')
  if (password.length < 8) throw new Error('Password must contain at least 8 characters.')
  if (password !== confirmation) throw new Error('The passwords do not match.')

  const hashedPassword = await bcrypt.hash(password, 12)
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role: 'admin',
    isActive: true,
    emailVerified: true,
  })

  console.log(`Admin account created for ${user.email}. You can now sign in at /login.`)
}

createAdmin()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect()
  })
