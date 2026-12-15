
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const nodemailer = require('nodemailer')
const User = require('../models/User')

const createVerificationTransport = () => {
  const { EMAIL_USER, EMAIL_PASS } = process.env
  if (!EMAIL_USER || !EMAIL_PASS) return null

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  })
}

// Register a new user
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Please provide name, email and password',
      })
    }

    if (name.trim().length < 2 || name.trim().length > 50) {
      return res.status(400).json({
        message: 'Name must contain 2 to 50 characters',
      })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        message: 'Please enter a valid email address',
      })
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters',
      })
    }

    const existingUser = await User.findOne({
      email: email.trim().toLowerCase(),
    })

    if (existingUser) {
      return res.status(409).json({
        message: 'Email is already registered',
      })
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    const verificationToken = crypto.randomBytes(32).toString('hex')

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      emailVerified: false,
      emailVerificationToken: crypto
        .createHash('sha256')
        .update(verificationToken)
        .digest('hex'),
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    })

    const transport = createVerificationTransport()
    if (!transport) {
      await User.deleteOne({ _id: user._id })
      return res.status(503).json({
        message: 'Email verification is unavailable. Configure EMAIL_USER and EMAIL_PASS, then try again.',
      })
    }

    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173')
      .split(',')[0]
      .trim()
      .replace(/\/$/, '')
    const verificationUrl = `${frontendUrl}/verify-email?token=${verificationToken}`

    try {
      await transport.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: 'Verify your LifeSync email',
        text: `Hi ${user.name},\n\nThanks for joining LifeSync. Verify your email by opening this link within 24 hours: ${verificationUrl}`,
        html: `<p>Hi ${user.name},</p><p>Thanks for joining LifeSync.</p><p><a href="${verificationUrl}">Verify your email address</a></p><p>This link expires in 24 hours.</p>`,
      })
    } catch (mailError) {
      await User.deleteOne({ _id: user._id })
      throw mailError
    }

    return res.status(201).json({
      message: 'Registration successful. Check your email for a verification link.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Email is already registered',
      })
    }

    console.error('Registration error:', error)

    return res.status(500).json({
      message: 'Server error during registration',
    })
  }
}

// Login an existing user
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message: 'Please provide email and password',
      })
    }

    // Find user by email
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    })

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password',
      })
    }

    // Compare entered password with hashed password
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    )

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: 'Invalid email or password',
      })
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'This account has been deactivated. Contact an administrator.',
      })
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        message: 'Please verify your email address before logging in.',
      })
    }

    user.lastLoginAt = new Date()
    await user.save()

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    return res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        preferences: user.preferences,
      },
    })
  } catch (error) {
    console.error('Login error:', error)

    return res.status(500).json({
      message: 'Server error during login',
    })
  }
}

const verifyEmail = async (req, res) => {
  try {
    const { token } = req.body
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ message: 'Invalid or missing email verification token.' })
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex')
    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: new Date() },
    })

    if (!user) {
      return res.status(400).json({ message: 'This verification link is invalid or expired. Please register again.' })
    }

    user.emailVerified = true
    user.emailVerificationToken = undefined
    user.emailVerificationExpires = undefined
    await user.save()

    return res.status(200).json({ message: 'Email verified successfully. You can now log in to LifeSync.' })
  } catch (error) {
    console.error('Email verification error:', error)
    return res.status(500).json({ message: 'Unable to verify email right now. Please try again later.' })
  }
}

module.exports = {
  registerUser,
  loginUser,
  verifyEmail,
}
