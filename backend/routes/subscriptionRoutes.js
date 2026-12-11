
const express = require('express')
const router = express.Router()

const {
  createSubscription,
  getSubscriptions,
  updateSubscription,
  deleteSubscription,
} = require('../controllers/subscriptionController')

const { protect } = require('../middleware/authMiddleware')

router.use(protect)

router.route('/')
  .post(createSubscription)
  .get(getSubscriptions)

router.route('/:id')
  .put(updateSubscription)
  .delete(deleteSubscription)

module.exports = router
