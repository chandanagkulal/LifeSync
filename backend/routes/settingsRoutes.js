
const express = require('express')
const router = express.Router()

const {
  getSettings,
  updateProfile,
  changePassword,
  updatePreferences,
} = require('../controllers/settingsController')

const { protect } = require('../middleware/authMiddleware')

router.use(protect)

router.get('/', getSettings)
router.put('/profile', updateProfile)
router.put('/password', changePassword)
router.put('/preferences', updatePreferences)

module.exports = router
