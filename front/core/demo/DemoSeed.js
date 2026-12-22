import { addDays, addMonths, endOfMonth, format, getDate, getDay, setDate, setHours, startOfDay, startOfMonth, subDays, subMonths } from 'date-fns'

// Starting data for demo mode, in the shapes the Pico backend returns: a household with a car, a kid and a dog.
// Dates are relative to today so the dashboard always has data.
// Tags named like a category also fill in that category, so typing "electricity 60" in the assistant ends up in Utilities.

const entity = (type, id, attributes) => ({ id: `${id}`, type, attributes })
const dateTime = (date, hour) => format(setHours(date, hour), 'yyyy-MM-dd HH:mm')
const idOf = (list, name) => (name ? list.find(({ attributes }) => [attributes.name, attributes.tag].includes(name)).id : null)

const accounts = [
  ['Checking', 'asset', 'defaultAsset', '2450.30', 'svgo-fluent-building-bank-20-regular'],
  ['Savings', 'asset', 'savingAsset', '8200', 'svgo-fluent-savings-24-regular'],
  ['Cash', 'asset', 'cashWalletAsset', '85', 'svgo-fluent-wallet-20-regular'],
  ['Credit card', 'asset', 'ccAsset', '-214.60', 'svgo-duo-card'],
  ['Employer', 'revenue'],
  ['Freelance client', 'revenue'],
  ['Landlord', 'expense'],
  ['Lidl', 'expense'],
  ['Bakery', 'expense'],
  ['Restaurant', 'expense'],
  ['Coffee shop', 'expense'],
  ['Office canteen', 'expense'],
  ['Shell', 'expense'],
  ['City parking', 'expense'],
  ['Public transport', 'expense'],
  ['Uber', 'expense'],
  ['Power company', 'expense'],
  ['Water company', 'expense'],
  ['Telecom', 'expense'],
  ['Pharmacy', 'expense'],
  ['Dental clinic', 'expense'],
  ['Kindergarten', 'expense'],
  ['Pet shop', 'expense'],
  ['Hair salon', 'expense'],
  ['Sports club', 'expense'],
  ['Cinema', 'expense'],
  ['Amazon', 'expense'],
  ['IKEA', 'expense'],
  ['H&M', 'expense'],
  ['Netflix', 'expense'],
  ['Spotify', 'expense'],
  ['Booking.com', 'expense'],
].map(([name, type, account_role = null, balance = '0', icon = null], index) =>
  entity('accounts', index + 1, { name, type, account_role, icon, currency_id: '1', currency_code: 'EUR', opening_balance: balance, current_balance: balance, active: true, include_net_worth: true }),
)

const categories = [
  ['Groceries', 'svgo-fluent-food-apple-20-regular'],
  ['Eating out', 'svgo-fluent-food-pizza-20-regular'],
  ['Coffee & snacks', 'svgo-duo-cup-hot'],
  ['Rent', 'svgo-fluent-building-home-16-regular'],
  ['Utilities', 'svgo-duo-lightbulb'],
  ['Home', 'svgo-duo-sofa'],
  ['Car', 'svgo-fluent-vehicle-car-profile-24-regular'],
  ['Public transport', 'svgo-duo-streets-map-point'],
  ['Health', 'svgo-fluent-dentist-20-regular'],
  ['Personal care', 'svgo-duo-scissors'],
  ['Clothing', 'svgo-duo-t-shirt'],
  ['Kids', 'svgo-fluent-kid1'],
  ['Pets', 'svgo-duo-paw'],
  ['Sport', 'svgo-duo-dumbbell-large'],
  ['Entertainment', 'svgo-duo-clapperboard-open-play'],
  ['Subscriptions', 'svgo-duo-tv'],
  ['Gifts', 'svgo-duo-gift'],
  ['Travel', 'svgo-duo-suitcase'],
  ['Insurance', 'svgo-duo-umbrella'],
  ['Salary', 'svgo-fluent-wallet-20-regular'],
  ['Side income', 'svgo-duo-laptop'],
].map(([name, icon], index) => entity('categories', index + 1, { name, icon }))

// [tag, icon, parent], parents first
const tags = [
  ['utilities', 'svgo-duo-lightbulb'],
  ['electricity', 'svgo-duo-lightning', 'utilities'],
  ['water', 'svgo-duo-waterdrop', 'utilities'],
  ['gas', 'svgo-duo-flame', 'utilities'],
  ['internet', 'svgo-duo-wi-fi-router', 'utilities'],
  ['phone', 'svgo-duo-iphone', 'utilities'],
  ['car', 'svgo-fluent-vehicle-car-profile-24-regular'],
  ['fuel', 'svgo-duo-fuel', 'car'],
  ['parking', 'svgo-duo-map', 'car'],
  ['car service', 'svgo-duo-settings', 'car'],
  ['health', 'svgo-duo-health'],
  ['dentist', 'svgo-fluent-dentist-20-regular', 'health'],
  ['doctor', 'svgo-duo-stethoscope', 'health'],
  ['home', 'svgo-duo-home-angle-2'],
  ['furniture', 'svgo-duo-armchair', 'home'],
  ['cleaning', 'svgo-duo-washing-machine', 'home'],
  ['kids', 'svgo-fluent-kid1'],
  ['kindergarten', 'svgo-fluent-school', 'kids'],
  ['toys', 'svgo-duo-balloon', 'kids'],
  ['pets', 'svgo-duo-paw'],
  ['vet', 'svgo-duo-syringe', 'pets'],
  ['vacation', 'svgo-duo-sun-2'],
  ['family', 'svgo-duo-heart'],
  ['work', 'svgo-duo-case-round'],
  ['birthday', 'svgo-duo-confetti-minimalistic'],
  ['to check', 'svgo-duo-clipboard-list'],
].reduce((list, [tag, icon, parent]) => [...list, entity('tags', list.length + 1, { tag, icon, parent_id: idOf(list, parent), description: null, date: null, is_todo: tag === 'to check' })], [])

// [name, icon, first day, last day, budget, people, note], days relative to today
const events = [
  ['Weekend by the sea', 'svgo-duo-suitcase', -52, -45, '450', 3, 'The first trip with the new car'],
  ['Ski trip', 'svgo-duo-case-round', 40, 46, '1800', 4, null],
]
events.forEach(([tag, icon, start, end, budget, participants, description]) => {
  const day = (offset) => format(addDays(new Date(), offset), 'yyyy-MM-dd')
  tags.push(
    entity('tags', tags.length + 1, {
      tag,
      icon,
      parent_id: null,
      description,
      date: day(end),
      is_todo: false,
      is_event: true,
      event_start_date: day(start),
      event_budget: budget,
      event_currency_id: '1',
      event_participants: participants,
      event_completed_at: null,
    }),
  )
})

// The tag names plus their parents, as the app saves them
const withParents = (names) =>
  tags
    .filter(({ id, attributes }) => names.includes(attributes.tag) || tags.some((child) => child.attributes.parent_id === id && names.includes(child.attributes.tag)))
    .map((tag) => tag.attributes.tag)

const budgets = [
  ['Groceries', '450', 'svgo-fluent-food-apple-20-regular'],
  ['Eating out', '300', 'svgo-fluent-food-pizza-20-regular'],
  ['Transport', '250', 'svgo-fluent-vehicle-car-profile-24-regular'],
  ['Fun', '150', 'svgo-duo-clapperboard-open-play'],
].map(([name, auto_budget_amount, icon], index) =>
  entity('budgets', index + 1, { name, icon, active: true, auto_budget_type: 'reset', auto_budget_period: 'monthly', auto_budget_amount, currency_id: '1' }),
)

// [name, extra names, type, source, destination, category, budget, tags, amount]
const templates = [
  ['Coffee', ['espresso', 'cappuccino', 'latte'], 'withdrawal', 'Cash', 'Coffee shop', 'Coffee & snacks', 'Eating out', [], '3.50'],
  ['Lunch', ['canteen'], 'withdrawal', 'Checking', 'Office canteen', 'Eating out', 'Eating out', ['work'], '9.50'],
  ['Pizza', ['takeaway', 'food delivery'], 'withdrawal', 'Credit card', 'Restaurant', 'Eating out', 'Eating out', ['family'], '24'],
  ['Lidl', ['supermarket', 'weekly shopping'], 'withdrawal', 'Checking', 'Lidl', 'Groceries', 'Groceries', [], '50'],
  ['Bakery', ['bread', 'croissant'], 'withdrawal', 'Cash', 'Bakery', 'Groceries', 'Groceries', [], '4.20'],
  ['Fuel', ['petrol', 'diesel'], 'withdrawal', 'Checking', 'Shell', 'Car', 'Transport', ['fuel'], '60'],
  ['Parking', [], 'withdrawal', 'Cash', 'City parking', 'Car', 'Transport', ['parking'], '3'],
  ['Bus ticket', ['metro', 'tram'], 'withdrawal', 'Checking', 'Public transport', 'Public transport', 'Transport', [], '2.40'],
  ['Taxi', ['uber', 'bolt'], 'withdrawal', 'Credit card', 'Uber', 'Public transport', 'Transport', [], '12'],
  ['Pharmacy', ['medicine', 'vitamins'], 'withdrawal', 'Checking', 'Pharmacy', 'Health', null, ['health'], '15'],
  ['Swimming', ['pool'], 'withdrawal', 'Checking', 'Sports club', 'Sport', 'Fun', [], '8'],
  ['Haircut', ['barber', 'hairdresser'], 'withdrawal', 'Cash', 'Hair salon', 'Personal care', null, [], '22'],
  ['Cinema', ['movie'], 'withdrawal', 'Credit card', 'Cinema', 'Entertainment', 'Fun', ['family'], '26'],
  ['Dog food', [], 'withdrawal', 'Checking', 'Pet shop', 'Pets', null, ['pets'], '35'],
  ['Rent', [], 'withdrawal', 'Checking', 'Landlord', 'Rent', null, [], '950'],
  ['Salary', ['paycheck'], 'deposit', 'Employer', 'Checking', 'Salary', null, [], '3200'],
  ['Cash withdrawal', ['atm'], 'transfer', 'Checking', 'Cash', null, null, [], '100'],
  ['Move to savings', [], 'transfer', 'Checking', 'Savings', null, null, [], '300'],
].map(([name, extraNames, type, source, destination, category, budget, tagNames, amount], index) => ({
  id: `${index + 1}`,
  name,
  extra_names: extraNames.map((name) => ({ name })),
  amount,
  description: name,
  account_source_id: idOf(accounts, source),
  account_destination_id: idOf(accounts, destination),
  category_id: idOf(categories, category),
  budget_id: idOf(budgets, budget),
  tags: withParents(tagNames).map((name) => ({ tag_id: idOf(tags, name) })),
  type,
}))

const onDays =
  (...days) =>
  (date) =>
    days.includes(getDate(date))
const onWeekdays =
  (...weekdays) =>
  (date) =>
    weekdays.includes(getDay(date))
const daysAgo =
  (...days) =>
  (date, day) =>
    days.includes(day)

// [when, hour, type, source, destination, category, budget, description, tags, min amount, max amount]
const history = [
  [onDays(1), 9, 'deposit', 'Employer', 'Checking', 'Salary', null, 'Salary', [], 3200, 3200],
  [daysAgo(24, 66), 14, 'deposit', 'Freelance client', 'Checking', 'Side income', null, 'Website project', ['work'], 220, 380],
  [onDays(2), 11, 'transfer', 'Checking', 'Savings', null, null, 'Monthly savings', [], 300, 300],
  [onDays(5, 20), 12, 'transfer', 'Checking', 'Cash', null, null, 'Cash withdrawal', [], 100, 100],
  [onDays(27), 10, 'transfer', 'Checking', 'Credit card', null, null, 'Credit card payment', [], 200, 340],

  [onDays(1), 10, 'withdrawal', 'Checking', 'Landlord', 'Rent', null, 'Rent', [], 950, 950],
  [onDays(8), 9, 'withdrawal', 'Checking', 'Power company', 'Utilities', null, 'Electricity bill', ['electricity'], 52, 78],
  [onDays(10), 9, 'withdrawal', 'Checking', 'Power company', 'Utilities', null, 'Gas bill', ['gas'], 30, 65],
  [onDays(12), 9, 'withdrawal', 'Checking', 'Water company', 'Utilities', null, 'Water bill', ['water'], 18, 27],
  [onDays(6), 8, 'withdrawal', 'Checking', 'Telecom', 'Utilities', null, 'Internet', ['internet'], 29.9, 29.9],
  [onDays(6), 8, 'withdrawal', 'Checking', 'Telecom', 'Utilities', null, 'Phone plan', ['phone'], 15, 15],
  [onDays(3), 7, 'withdrawal', 'Credit card', 'Netflix', 'Subscriptions', null, 'Netflix', [], 15.99, 15.99],
  [onDays(14), 7, 'withdrawal', 'Credit card', 'Spotify', 'Subscriptions', null, 'Spotify', [], 10.99, 10.99],
  [onDays(4), 9, 'withdrawal', 'Checking', 'Kindergarten', 'Kids', null, 'Kindergarten fee', ['kindergarten'], 180, 180],

  [onWeekdays(6), 11, 'withdrawal', 'Checking', 'Lidl', 'Groceries', 'Groceries', 'Weekly shopping', [], 55, 95],
  [onWeekdays(3), 18, 'withdrawal', 'Checking', 'Lidl', 'Groceries', 'Groceries', 'Groceries', [], 14, 38],
  [onWeekdays(0), 9, 'withdrawal', 'Cash', 'Bakery', 'Groceries', 'Groceries', 'Bread and croissants', [], 3, 9],
  [onWeekdays(1, 4), 8, 'withdrawal', 'Cash', 'Coffee shop', 'Coffee & snacks', 'Eating out', 'Coffee', [], 2.8, 5.5],
  [onWeekdays(2, 4), 13, 'withdrawal', 'Checking', 'Office canteen', 'Eating out', 'Eating out', 'Lunch', ['work'], 8, 13],
  [onWeekdays(5), 20, 'withdrawal', 'Credit card', 'Restaurant', 'Eating out', 'Eating out', 'Dinner', ['family'], 22, 48],

  [onDays(9, 19, 29), 8, 'withdrawal', 'Checking', 'Shell', 'Car', 'Transport', 'Fuel', ['fuel'], 48, 68],
  [onWeekdays(2), 17, 'withdrawal', 'Cash', 'City parking', 'Car', 'Transport', 'Parking', ['parking'], 1.5, 5],
  [onDays(11, 25), 8, 'withdrawal', 'Checking', 'Public transport', 'Public transport', 'Transport', 'Bus ticket', [], 2.4, 2.4],
  [onDays(16), 23, 'withdrawal', 'Credit card', 'Uber', 'Public transport', 'Transport', 'Taxi home', [], 9, 19],
  [daysAgo(38), 10, 'withdrawal', 'Checking', 'Shell', 'Car', null, 'Oil change', ['car service'], 120, 160],

  [onDays(13), 18, 'withdrawal', 'Checking', 'Pharmacy', 'Health', null, 'Vitamins', ['health'], 12, 32],
  [daysAgo(29), 15, 'withdrawal', 'Checking', 'Dental clinic', 'Health', null, 'Dentist checkup', ['dentist'], 70, 90],
  [onDays(17), 17, 'withdrawal', 'Cash', 'Hair salon', 'Personal care', null, 'Haircut', [], 22, 22],
  [onDays(7, 21), 19, 'withdrawal', 'Checking', 'Sports club', 'Sport', 'Fun', 'Swimming', [], 8, 8],
  [onDays(15), 19, 'withdrawal', 'Credit card', 'Cinema', 'Entertainment', 'Fun', 'Movie night', ['family'], 20, 34],
  [onDays(18), 12, 'withdrawal', 'Checking', 'Pet shop', 'Pets', null, 'Dog food', ['pets'], 30, 42],
  [daysAgo(12, 59), 16, 'withdrawal', 'Credit card', 'H&M', 'Clothing', null, 'Clothes', [], 35, 90],
  [daysAgo(33), 13, 'withdrawal', 'Credit card', 'IKEA', 'Home', null, 'Bookshelf', ['furniture'], 79, 99],
  [daysAgo(19, 71), 12, 'withdrawal', 'Credit card', 'Amazon', 'Gifts', 'Fun', 'Birthday present', ['birthday'], 25, 45],
  [daysAgo(4, 10), 21, 'withdrawal', 'Credit card', 'Amazon', 'Home', null, 'Amazon order', ['to check'], 18, 60],

  [daysAgo(52), 20, 'withdrawal', 'Credit card', 'Booking.com', 'Travel', null, 'Weekend hotel', ['vacation', 'Weekend by the sea'], 210, 260],
  [daysAgo(45), 19, 'withdrawal', 'Credit card', 'Restaurant', 'Travel', null, 'Seafood dinner', ['vacation', 'family', 'Weekend by the sea'], 55, 75],
  [daysAgo(49), 11, 'withdrawal', 'Credit card', 'Shell', 'Car', null, 'Fuel for the trip', ['fuel', 'Weekend by the sea'], 45, 60],
  [daysAgo(44), 10, 'deposit', 'Freelance client', 'Checking', 'Travel', null, 'Friends paid their share', ['Weekend by the sea'], 90, 90],
]

// 92 days always include the first day of the last three months
const transactionList = () => {
  const today = startOfDay(new Date())
  const days = Array.from({ length: 92 }, (_, day) => [subDays(today, day), day])

  return days
    .flatMap(([date, day]) => history.filter(([when, hour]) => when(date, day) && setHours(date, hour) <= new Date()).map((row) => [date, day, ...row.slice(1)]))
    .map(([date, day, hour, type, source, destination, category, budget, description, tagNames, min, max], index) =>
      entity('transactions', index + 1, {
        group_title: null,
        transactions: [
          {
            transaction_journal_id: `${index + 1}`,
            type,
            date: dateTime(date, hour),
            description,
            amount: (min + ((max - min) * ((day * 37) % 100)) / 100).toFixed(2),
            currency_id: '1',
            currency_code: 'EUR',
            source_id: idOf(accounts, source),
            destination_id: idOf(accounts, destination),
            category_id: idOf(categories, category),
            budget_id: idOf(budgets, budget),
            tags: withParents(tagNames),
            notes: null,
          },
        ],
      }),
    )
}

// Demo GET ignores start/end, so this month's expected and paid dates are fixed relative to today
const subscriptionList = (today) => {
  const day = (date) => format(date, 'yyyy-MM-dd')
  const monthStart = startOfMonth(today)
  const gymDates = [0, 7, 14, 21, 28].map((offset) => addDays(monthStart, offset)).filter((date) => date <= endOfMonth(today))
  const subscription = (id, attributes) => entity('bills', id, { currency_id: '1', currency_code: 'EUR', skip: 0, active: true, notes: null, end_date: null, extension_date: null, ...attributes })
  const monthly = (id, name, amount, dayOfMonth) => {
    const payDate = setDate(today, dayOfMonth)
    const isPaid = payDate <= today
    return subscription(id, {
      name,
      amount_min: amount,
      amount_max: amount,
      repeat_freq: 'monthly',
      date: day(subMonths(payDate, 6)),
      pay_dates: [day(payDate)],
      paid_dates: isPaid ? [{ date: day(payDate) }] : [],
      next_expected_match: day(isPaid ? addMonths(payDate, 1) : payDate),
    })
  }
  return [
    monthly(1, 'Netflix', '15.99', 3),
    monthly(4, 'Spotify', '10.99', 14),
    monthly(5, 'Internet', '29.90', 6),
    monthly(6, 'Phone plan', '15', 6),
    subscription(2, {
      name: 'Gym',
      amount_min: '12',
      amount_max: '12',
      repeat_freq: 'weekly',
      date: day(monthStart),
      pay_dates: gymDates.map(day),
      paid_dates: [{ date: day(gymDates[0]) }],
      next_expected_match: day(gymDates[1]),
    }),
    subscription(3, {
      name: 'Car insurance',
      amount_min: '480',
      amount_max: '480',
      repeat_freq: 'yearly',
      date: day(subMonths(today, 10)),
      extension_date: day(addDays(today, 20)),
      pay_dates: [],
      paid_dates: [],
      next_expected_match: day(addDays(today, 60)),
    }),
  ]
}

const piggyBankList = (today) =>
  [
    ['Summer vacation', 'svgo-duo-sun-2', '2000', '650', 180],
    ['Emergency fund', 'svgo-duo-umbrella', '6000', '4200', 365],
    ['New laptop', 'svgo-duo-laptop', '1200', '380', 120],
  ].map(([name, icon, target_amount, current_amount, daysLeft], index) =>
    entity('piggy-banks', index + 1, {
      name,
      icon,
      target_amount,
      current_amount,
      accounts: [{ account_id: idOf(accounts, 'Savings'), current_amount }],
      currency_id: '1',
      start_date: format(subMonths(today, 2), 'yyyy-MM-dd'),
      target_date: format(addDays(today, daysLeft), 'yyyy-MM-dd'),
    }),
  )

const recurrenceList = (today) =>
  [
    ['Rent', 'withdrawal', 1, '950', 'Checking', 'Landlord', 'Rent', []],
    ['Monthly savings', 'transfer', 2, '300', 'Checking', 'Savings', null, []],
    ['Kindergarten fee', 'withdrawal', 4, '180', 'Checking', 'Kindergarten', 'Kids', ['kindergarten']],
  ].map(([title, type, dayOfMonth, amount, source, destination, category, tagNames], index) =>
    entity('recurrences', index + 1, {
      type,
      title,
      first_date: format(setDate(subMonths(today, 3), dayOfMonth), 'yyyy-MM-dd'),
      active: true,
      repetitions: [{ type: 'monthly', moment: `${dayOfMonth}`, skip: 0, weekend: 1 }],
      transactions: [
        {
          id: `${index + 1}`,
          description: title,
          amount,
          currency_id: '1',
          currency_code: 'EUR',
          source_id: idOf(accounts, source),
          destination_id: idOf(accounts, destination),
          category_id: idOf(categories, category),
          tags: withParents(tagNames),
        },
      ],
    }),
  )

export function createDemoSeed() {
  const today = new Date()
  const transactions = transactionList()

  return {
    nextId: transactions.length + 100,
    currencies: [entity('currencies', 1, { code: 'EUR', name: 'Euro', symbol: '€', decimal_places: 2, default: true, enabled: true })],
    accounts,
    categories,
    tags,
    budgets,
    'budget-limits': [],
    'piggy-banks': piggyBankList(today),
    bills: subscriptionList(today),
    recurrences: recurrenceList(today),
    'transaction-templates': templates,
    transactions,
  }
}
