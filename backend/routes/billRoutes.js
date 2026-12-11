
const express = require('express')
const router = express.Router()

const {
  createBill,
  getBills,
  updateBill,
  deleteBill,
} = require('../controllers/billController')

const { protect } = require('../middleware/authMiddleware')

router.use(protect)

router.route('/')
  .post(createBill)
  .get(getBills)

router.route('/:id')
  .put(updateBill)
  .delete(deleteBill)

module.exports = router
