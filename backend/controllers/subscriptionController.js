
const Subscription = require('../models/Subscription')
const { createImmediateReminder } = require('../services/reminderService')

// Convert recurring payments into monthly spending
const getMonthlyAmount = (amount, billingCycle) => {
  if (billingCycle === 'Weekly') {
    return (amount * 52) / 12
  }

  if (billingCycle === 'Yearly') {
    return amount / 12
  }

  return amount
}

// @desc   Create subscription
// @route  POST /api/subscriptions
const createSubscription = async (req, res) => {
  try {
    const {
      name,
      category,
      amount,
      billingCycle,
      nextBillingDate,
      status,
      paymentMethod,
      notes,
    } = req.body

    if (!name || !amount || !nextBillingDate) {
      return res.status(400).json({
        message: 'Name, amount and next billing date are required',
      })
    }

    const subscription = await Subscription.create({
      user: req.user._id,
      name,
      category,
      amount,
      billingCycle,
      nextBillingDate,
      status,
      paymentMethod,
      notes,
    })

    if (subscription.status === 'Active') {
      await createImmediateReminder({
        userId: req.user._id,
        sourceType: 'subscription',
        record: subscription,
      }).catch((error) => console.error('Immediate subscription reminder failed:', error.message))
    }

    res.status(201).json({
      message: 'Subscription created successfully',
      subscription,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// @desc   Get all subscriptions
// @route  GET /api/subscriptions
const getSubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({
      user: req.user._id,
    }).sort({ nextBillingDate: 1 })

    const activeSubscriptions = subscriptions.filter(
      (item) => item.status === 'Active'
    )

    const monthlySpend = activeSubscriptions.reduce(
      (total, item) =>
        total + getMonthlyAmount(item.amount, item.billingCycle),
      0
    )

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const next30Days = new Date(today)
    next30Days.setDate(next30Days.getDate() + 30)

    const upcomingRenewals = activeSubscriptions.filter((item) => {
      const renewalDate = new Date(item.nextBillingDate)
      renewalDate.setHours(0, 0, 0, 0)

      return renewalDate >= today && renewalDate <= next30Days
    })

    res.status(200).json({
      count: subscriptions.length,
      summary: {
        totalSubscriptions: subscriptions.length,
        activeSubscriptions: activeSubscriptions.length,
        monthlySpend: Number(monthlySpend.toFixed(2)),
        yearlySpend: Number((monthlySpend * 12).toFixed(2)),
        upcomingRenewals: upcomingRenewals.length,
      },
      subscriptions,
    })
  } catch (error) {
    res.status(500).json({
      message: error.message,
    })
  }
}

// @desc   Update subscription
// @route  PUT /api/subscriptions/:id
const updateSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      _id: req.params.id,
      user: req.user._id,
    })

    if (!subscription) {
      return res.status(404).json({
        message: 'Subscription not found',
      })
    }

    const allowedFields = [
      'name',
      'category',
      'amount',
      'billingCycle',
      'nextBillingDate',
      'status',
      'paymentMethod',
      'notes',
    ]

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        subscription[field] = req.body[field]
      }
    })

    const updatedSubscription = await subscription.save()

    res.status(200).json({
      message: 'Subscription updated successfully',
      subscription: updatedSubscription,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// @desc   Delete subscription
// @route  DELETE /api/subscriptions/:id
const deleteSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    })

    if (!subscription) {
      return res.status(404).json({
        message: 'Subscription not found',
      })
    }

    res.status(200).json({
      message: 'Subscription deleted successfully',
    })
  } catch (error) {
    res.status(500).json({
      message: error.message,
    })
  }
}

module.exports = {
  createSubscription,
  getSubscriptions,
  updateSubscription,
  deleteSubscription,
}
