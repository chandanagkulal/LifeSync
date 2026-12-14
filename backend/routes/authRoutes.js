const { protect } = require('../middleware/authMiddleware')
const express = require('express')
const router = express.Router()

const {
  registerUser,
  loginUser,
  verifyEmail,
} = require('../controllers/authController')

// Registration route
router.post('/register', registerUser)

// Login route
router.post('/login', loginUser)
router.post('/verify-email', verifyEmail)

// Protected test route
router.get('/profile', protect, (req, res) => {
  res.status(200).json({
    message: 'You are authorized!',
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
    },
  })
})

module.exports = router
