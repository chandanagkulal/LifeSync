
const Task = require('../models/Task')
const Expense = require('../models/Expense')
const Bill = require('../models/Bill')
const Subscription = require('../models/Subscription')
const Goal = require('../models/Goal')

// @desc   Get analytics for the logged-in user
// @route  GET /api/analytics
const getAnalytics = async (req, res) => {
  try {
    const userId = req.user._id

    // Fetch the logged-in user's records
    const [
      tasks,
      expenses,
      bills,
      subscriptions,
      goals,
    ] = await Promise.all([
      Task.find({ user: userId }),
      Expense.find({ user: userId }),
      Bill.find({ user: userId }),
      Subscription.find({ user: userId }),
      Goal.find({ user: userId }),
    ])

    // TASK ANALYTICS
    const completedTasks = tasks.filter(
      (task) => task.status === 'Completed'
    ).length

    const pendingTasks = tasks.filter(
      (task) => task.status === 'Pending'
    ).length

    const inProgressTasks = tasks.filter(
      (task) => task.status === 'In Progress'
    ).length

    const taskCompletionRate = tasks.length
      ? Math.round((completedTasks / tasks.length) * 100)
      : 0

    // EXPENSE ANALYTICS
    const totalIncome = expenses
      .filter((item) => item.type === 'Income')
      .reduce((sum, item) => sum + Number(item.amount || 0), 0)

    const totalExpenses = expenses
      .filter((item) => item.type === 'Expense')
      .reduce((sum, item) => sum + Number(item.amount || 0), 0)

    const balance = totalIncome - totalExpenses

    // EXPENSE CATEGORY BREAKDOWN
    const categoryTotals = {}

    expenses
      .filter((item) => item.type === 'Expense')
      .forEach((item) => {
        const category = item.category || 'Other'
        categoryTotals[category] =
          (categoryTotals[category] || 0) + Number(item.amount || 0)
      })

    const expenseCategories = Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        category,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount)

    // BILL ANALYTICS
    const paidBills = bills.filter(
      (bill) => bill.status === 'Paid'
    )

    const pendingBills = bills.filter(
      (bill) => bill.status === 'Pending'
    )

    const totalBillAmount = bills.reduce(
      (sum, bill) => sum + Number(bill.amount || 0),
      0
    )

    const paidBillAmount = paidBills.reduce(
      (sum, bill) => sum + Number(bill.amount || 0),
      0
    )

    const pendingBillAmount = pendingBills.reduce(
      (sum, bill) => sum + Number(bill.amount || 0),
      0
    )

    // SUBSCRIPTION ANALYTICS
    const activeSubscriptions = subscriptions.filter(
      (subscription) => subscription.status === 'Active'
    )

    const monthlySubscriptionCost = activeSubscriptions.reduce(
      (sum, subscription) => {
        const amount = Number(subscription.amount || 0)

        // Support either billingCycle or billing field names
        const cycle = String(
          subscription.billingCycle || subscription.billing || 'Monthly'
        ).toLowerCase()

        if (cycle.includes('year')) return sum + amount / 12
        if (cycle.includes('week')) return sum + (amount * 52) / 12
        if (cycle.includes('quarter')) return sum + amount / 3

        return sum + amount
      },
      0
    )

    // GOAL ANALYTICS
    const completedGoals = goals.filter(
      (goal) => goal.status === 'Completed'
    ).length

    const averageGoalProgress = goals.length
      ? Math.round(
          goals.reduce(
            (sum, goal) => sum + Number(goal.progress || 0),
            0
          ) / goals.length
        )
      : 0

    // SIX-MONTH INCOME AND EXPENSE TREND
    const monthlyTrend = []

    const now = new Date()

    for (let offset = 5; offset >= 0; offset--) {
      const date = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth() - offset,
          1
        )
      )

      const year = date.getUTCFullYear()
      const month = date.getUTCMonth()

      const monthExpenses = expenses.filter((item) => {
        const itemDate = new Date(item.date)

        return (
          itemDate.getUTCFullYear() === year &&
          itemDate.getUTCMonth() === month
        )
      })

      const income = monthExpenses
        .filter((item) => item.type === 'Income')
        .reduce((sum, item) => sum + Number(item.amount || 0), 0)

      const expense = monthExpenses
        .filter((item) => item.type === 'Expense')
        .reduce((sum, item) => sum + Number(item.amount || 0), 0)

      monthlyTrend.push({
        month: date.toLocaleDateString('en-IN', {
          month: 'short',
          timeZone: 'UTC',
        }),
        income,
        expenses: expense,
      })
    }

    res.status(200).json({
      message: 'Analytics retrieved successfully',

      tasks: {
        total: tasks.length,
        completed: completedTasks,
        pending: pendingTasks,
        inProgress: inProgressTasks,
        completionRate: taskCompletionRate,
      },

      finances: {
        totalIncome,
        totalExpenses,
        balance,
        expenseCategories,
        monthlyTrend,
      },

      bills: {
        total: bills.length,
        totalAmount: totalBillAmount,
        paid: paidBills.length,
        pending: pendingBills.length,
        paidAmount: paidBillAmount,
        pendingAmount: pendingBillAmount,
      },

      subscriptions: {
        total: subscriptions.length,
        active: activeSubscriptions.length,
        monthlyCost: Number(monthlySubscriptionCost.toFixed(2)),
        yearlyCost: Number((monthlySubscriptionCost * 12).toFixed(2)),
      },

      goals: {
        total: goals.length,
        completed: completedGoals,
        averageProgress: averageGoalProgress,
      },
    })
  } catch (error) {
    console.error('Analytics error:', error)

    res.status(500).json({
      message: 'Unable to retrieve analytics',
      error: error.message,
    })
  }
}

module.exports = { getAnalytics }
