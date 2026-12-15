
const jwt = require('jsonwebtoken')
const User = require('../models/User')

// Protect routes using JWT authentication
const protect = async (req, res, next) => {
  try {
    let token

    // Check Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1]
    }

    // Check whether token exists
    if (!token) {
      return res.status(401).json({
        message: 'Not authorized. No token provided.',
      })
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // Find user associated with token
    const user = await User.findById(decoded.id).select('-password')

    if (!user) {
      return res.status(401).json({
        message: 'Not authorized. User not found.',
      })
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'This account has been deactivated. Contact an administrator.',
      })
    }

    // Attach logged-in user to request
    req.user = user

    // Continue to controller
    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Not authorized. Invalid or expired token.',
    })
  }
}

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Administrator access required.' })
  }

  return next()
}

module.exports = { protect, requireAdmin }
