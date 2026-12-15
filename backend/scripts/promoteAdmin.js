require('dotenv').config()

const mongoose = require('mongoose')
const User = require('../models/User')

const promoteAdmin = async () => {
  const email = process.argv[2]?.trim().toLowerCase()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Usage: npm run admin:promote -- existing-verified-email@example.com')
  }
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required in backend/.env')

  await mongoose.connect(process.env.MONGO_URI)
  const user = await User.findOne({ email })
  if (!user) throw new Error('No account exists for that email. Register and verify it first.')
  if (!user.emailVerified) throw new Error('Verify the email before granting administrator access.')

  user.role = 'admin'
  user.isActive = true
  await user.save()
  console.log(`Administrator role granted to ${user.email}.`)
}

promoteAdmin()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect()
  })
