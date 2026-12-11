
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

module.exports = { protect }
