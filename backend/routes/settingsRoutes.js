
const express = require('express')
const router = express.Router()

const {
  getSettings,
  updateProfile,
  changePassword,
  updatePreferences,
  resetAppearancePreferences,
} = require('../controllers/settingsController')

const { protect } = require('../middleware/authMiddleware')

router.use(protect)

router.get('/', getSettings)
router.put('/profile', updateProfile)
router.put('/password', changePassword)
router.put('/preferences', updatePreferences)
router.post('/appearance/reset', resetAppearancePreferences)

module.exports = router
