const INCOME_CATEGORIES = [
  'Salary', 'Freelancing', 'Part-time Work', 'Investments', 'Gifts', 'Other Income',
  // Keep previously saved category values valid for existing records.
  'Freelance', 'Business', 'Investment', 'Gift', 'Other',
]

const EXPENSE_CATEGORIES = [
  'Food & Groceries', 'Transport', 'Shopping', 'Health', 'Education',
  'Entertainment', 'Bills', 'Other',
  // Keep previously saved category values valid for existing records.
  'Food',
]

const ALL_TRANSACTION_CATEGORIES = [...new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES])]

function calculateFinanceSummary(transactions, now = new Date()) {
  const totals = transactions.reduce((summary, item) => {
    const amount = Number(item.amount) || 0
    if (item.type === 'Income') summary.totalIncome += amount
    if (item.type === 'Expense') summary.totalExpenses += amount
    return summary
  }, { totalIncome: 0, totalExpenses: 0 })

  const startOfMonth = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  const startOfNextMonth = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  const monthlyTransactions = transactions.filter((item) => {
    const date = new Date(item.date).getTime()
    return date >= startOfMonth && date < startOfNextMonth
  })

  const monthly = monthlyTransactions.reduce((summary, item) => {
    const amount = Number(item.amount) || 0
    if (item.type === 'Income') summary.monthlyIncome += amount
    if (item.type === 'Expense') summary.monthlyExpenses += amount
    return summary
  }, { monthlyIncome: 0, monthlyExpenses: 0 })

  const monthlySavings = monthly.monthlyIncome - monthly.monthlyExpenses
  return {
    ...totals,
    balance: totals.totalIncome - totals.totalExpenses,
    ...monthly,
    monthlySavings,
    savingsPercentage: monthly.monthlyIncome > 0
      ? (monthlySavings / monthly.monthlyIncome) * 100
      : 0,
  }
}

function buildMonthlyTrend(transactions, now = new Date(), monthCount = 6) {
  return Array.from({ length: monthCount }, (_, index) => {
    const offset = monthCount - index - 1
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1))
    const year = date.getUTCFullYear()
    const monthIndex = date.getUTCMonth()
    const monthTransactions = transactions.filter((item) => {
      const itemDate = new Date(item.date)
      return itemDate.getUTCFullYear() === year && itemDate.getUTCMonth() === monthIndex
    })
    const income = monthTransactions
      .filter((item) => item.type === 'Income')
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
    const expenses = monthTransactions
      .filter((item) => item.type === 'Expense')
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
    const savings = income - expenses
    return {
      month: date.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }),
      monthKey: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
      income,
      expenses,
      savings,
      savingsPercentage: income > 0 ? (savings / income) * 100 : 0,
    }
  })
}

module.exports = {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  ALL_TRANSACTION_CATEGORIES,
  calculateFinanceSummary,
  buildMonthlyTrend,
}
