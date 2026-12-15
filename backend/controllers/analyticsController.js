
const Task = require('../models/Task')
const Expense = require('../models/Expense')
const Bill = require('../models/Bill')
const Subscription = require('../models/Subscription')
const Goal = require('../models/Goal')
const { calculateFinanceSummary, buildMonthlyTrend } = require('../utils/finance')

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
    const financeSummary = calculateFinanceSummary(expenses)
    const { totalIncome, totalExpenses, balance } = financeSummary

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

    const monthlyTrend = buildMonthlyTrend(expenses)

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
        monthlyIncome: financeSummary.monthlyIncome,
        monthlyExpenses: financeSummary.monthlyExpenses,
        monthlySavings: financeSummary.monthlySavings,
        savingsPercentage: financeSummary.savingsPercentage,
        expenseCategories,
        monthlyTrend,
        incomeTrend: monthlyTrend.map(({ month, monthKey, income }) => ({ month, monthKey, amount: income })),
        expenseTrend: monthlyTrend.map(({ month, monthKey, expenses: amount }) => ({ month, monthKey, amount })),
        savingsTrend: monthlyTrend.map(({ month, monthKey, savings }) => ({ month, monthKey, amount: savings })),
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
