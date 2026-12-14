
const Bill = require('../models/Bill')
const { createImmediateReminder } = require('../services/reminderService')

// Create bill
const createBill = async (req, res) => {
  try {
    const {
      title,
      category,
      amount,
      dueDate,
      status,
      recurrence,
      notes,
    } = req.body

    if (!title || !category || !amount || !dueDate) {
      return res.status(400).json({
        message: 'Please provide title, category, amount and due date',
      })
    }

    const bill = await Bill.create({
      user: req.user._id,
      title,
      category,
      amount,
      dueDate,
      status: status || 'Pending',
      paymentDate:
        status === 'Paid' ? new Date() : null,
      recurrence: recurrence || 'One-time',
      notes: notes || '',
    })

    if (bill.status === 'Pending') {
      await createImmediateReminder({
        userId: req.user._id,
        sourceType: 'bill',
        record: bill,
      }).catch((error) => console.error('Immediate bill reminder failed:', error.message))
    }

    res.status(201).json({
      message: 'Bill created successfully',
      bill,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// Get all bills belonging to logged-in user
const getBills = async (req, res) => {
  try {
    const bills = await Bill.find({
      user: req.user._id,
    }).sort({ dueDate: 1 })

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const totalAmount = bills.reduce(
      (sum, bill) => sum + bill.amount,
      0
    )

    const paidBills = bills.filter(
      (bill) => bill.status === 'Paid'
    )

    const pendingBills = bills.filter(
      (bill) => bill.status === 'Pending'
    )

    const overdueBills = pendingBills.filter((bill) => {
      const dueDate = new Date(bill.dueDate)
      dueDate.setHours(0, 0, 0, 0)
      return dueDate < today
    })

    const summary = {
      totalBills: bills.length,
      totalAmount,
      totalPaid: paidBills.reduce(
        (sum, bill) => sum + bill.amount,
        0
      ),
      totalPending: pendingBills.reduce(
        (sum, bill) => sum + bill.amount,
        0
      ),
      totalOverdue: overdueBills.length,
    }

    res.status(200).json({
      count: bills.length,
      summary,
      bills,
    })
  } catch (error) {
    res.status(500).json({
      message: error.message,
    })
  }
}

// Update bill
const updateBill = async (req, res) => {
  try {
    const allowedFields = [
      'title',
      'category',
      'amount',
      'dueDate',
      'status',
      'recurrence',
      'notes',
    ]

    const updates = {}

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    })

    if (updates.status === 'Paid') {
      updates.paymentDate = new Date()
    } else if (updates.status === 'Pending') {
      updates.paymentDate = null
    }

    const bill = await Bill.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
      },
      updates,
      {
        new: true,
        runValidators: true,
      }
    )

    if (!bill) {
      return res.status(404).json({
        message: 'Bill not found',
      })
    }

    res.status(200).json({
      message: 'Bill updated successfully',
      bill,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// Delete bill
const deleteBill = async (req, res) => {
  try {
    const bill = await Bill.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    })

    if (!bill) {
      return res.status(404).json({
        message: 'Bill not found',
      })
    }

    res.status(200).json({
      message: 'Bill deleted successfully',
    })
  } catch (error) {
    res.status(500).json({
      message: error.message,
    })
  }
}

module.exports = {
  createBill,
  getBills,
  updateBill,
  deleteBill,
}
