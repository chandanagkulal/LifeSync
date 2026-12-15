const test = require('node:test')
const assert = require('node:assert/strict')
const {
  calculateFinanceSummary,
  buildMonthlyTrend,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
} = require('../utils/finance')

const now = new Date('2026-06-15T12:00:00.000Z')
const transactions = [
  { type: 'Income', amount: 4000, date: new Date('2026-06-02T00:00:00.000Z') },
  { type: 'Expense', amount: 1250, date: new Date('2026-06-08T00:00:00.000Z') },
  { type: 'Income', amount: 2000, date: new Date('2026-05-20T00:00:00.000Z') },
  { type: 'Expense', amount: 600, date: new Date('2026-05-25T00:00:00.000Z') },
]

test('finance summary separates lifetime totals and current month savings', () => {
  assert.deepEqual(calculateFinanceSummary(transactions, now), {
    totalIncome: 6000,
    totalExpenses: 1850,
    balance: 4150,
    monthlyIncome: 4000,
    monthlyExpenses: 1250,
    monthlySavings: 2750,
    savingsPercentage: 68.75,
  })
})

test('savings percentage safely returns zero when monthly income is zero', () => {
  const summary = calculateFinanceSummary([
    { type: 'Expense', amount: 50, date: new Date('2026-06-03T00:00:00.000Z') },
  ], now)
  assert.equal(summary.monthlySavings, -50)
  assert.equal(summary.savingsPercentage, 0)
})

test('monthly trend includes income, expenses, and savings from saved records', () => {
  const trend = buildMonthlyTrend(transactions, now, 2)
  assert.deepEqual(trend.map(({ monthKey, income, expenses, savings }) => ({ monthKey, income, expenses, savings })), [
    { monthKey: '2026-05', income: 2000, expenses: 600, savings: 1400 },
    { monthKey: '2026-06', income: 4000, expenses: 1250, savings: 2750 },
  ])
})

test('finance categories include new choices while retaining legacy category values', () => {
  for (const category of ['Freelancing', 'Part-time Work', 'Investments', 'Gifts', 'Other Income', 'Freelance']) {
    assert.ok(INCOME_CATEGORIES.includes(category))
  }
  for (const category of ['Food & Groceries', 'Transport', 'Shopping', 'Food']) {
    assert.ok(EXPENSE_CATEGORIES.includes(category))
  }
})
