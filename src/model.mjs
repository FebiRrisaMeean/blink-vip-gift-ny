export const plans = [
  {days: 30, label: '1 месяц', rub: 199, coins: 25},
  {days: 90, label: '3 месяца', rub: 499, coins: 65, discount: 15},
  {days: 180, label: '6 месяцев', rub: 899, coins: 110, discount: 25},
  {days: 360, label: '12 месяцев', rub: 1499, coins: 200, discount: 35},
];

export const coinPacks = [
  {coins: 10, rubles: 100},
  {coins: 30, rubles: 285},
  {coins: 50, rubles: 450},
  {coins: 100, rubles: 850},
  {coins: 300, rubles: 2400},
  {coins: 500, rubles: 3750, bonus: 25},
  {coins: 1000, rubles: 7000, bonus: 30},
];

export const friends = [
  {id: 'sonya', name: 'Соня Лис', username: 'sonya.lis', initials: 'СЛ', tone: 'pink'},
  {id: 'misha', name: 'Миша Север', username: 'misha.sever', initials: 'МС', tone: 'lime'},
  {id: 'lera', name: 'Лера Мирная', username: 'lera.mira', initials: 'ЛМ', tone: 'lavender'},
  {id: 'tim', name: 'Тим Вьюгин', username: 'tim.snow', initials: 'ТВ', tone: 'peach'},
  {id: 'dasha', name: 'Даша Малиновская-Ветрова', username: 'dasha.malina', initials: 'ДМ', tone: 'lavender'},
  {id: 'sasha', name: 'Саша Плюс', username: 'sasha.plus', initials: 'СП', tone: 'pink'},
  {id: 'nik', name: 'Ник Орлов', username: 'nik.orlov', initials: 'НО', tone: 'peach'},
  {id: 'alina', name: 'Алина Мятная', username: 'alina.mint', initials: 'АМ', tone: 'lime'},
  {id: 'mar', name: 'Маруся Светлова', username: 'marusya.light', initials: 'МС', tone: 'lavender'},
  {id: 'rus', name: 'Руслан Искров', username: 'ruslan.spark', initials: 'РИ', tone: 'pink'},
];

const presence = {
  sonya: 'онлайн', misha: 'онлайн', lera: '2 часа назад', tim: '1 день назад', alina: 'онлайн',
};
export const friendPresence = id => presence[id] ?? 'был недавно';
export const isOnline = id => presence[id] === 'онлайн';
export const delivered = order => Boolean(order && !['unpaid', 'pending', 'sending'].includes(order.status));

export const scenarios = {
  rub: {label: 'CloudPayments · рубли · новый VIP', cloudPayments: true},
  renewal: {label: 'CloudPayments · рубли · продление VIP', cloudPayments: true, recurring: true},
  coins: {label: 'Блинкоины', cloudPayments: false},
  low: {label: 'Блинкоины · мало на балансе', cloudPayments: false, low: true},
  lowFailure: {label: 'Блинкоины · первое пополнение не прошло', cloudPayments: false, low: true, failPackFirst: true},
  failure: {label: 'CloudPayments · рубли · первый платёж не прошёл', cloudPayments: true, failFirst: true},
};

export const giftPaymentMethod = scenario => scenarios[scenario].cloudPayments ? 'rub' : 'coins';

export const GIFT_MESSAGE_LIMIT = 80;
export const EMPTY_DRAFT = {friendId: '', days: 30, anonymous: false, message: ''};
export const DEMO_TODAY = '2026-12-20';
export const EXISTING_VIP = {end: '2027-01-12', charge: '2027-01-12', period: 30, rubles: 199};
const friendVip = {
  sonya: {end: '2027-01-24', charge: null, period: null, rubles: null},
  misha: EXISTING_VIP,
  lera: {end: '2027-01-24', charge: null, period: null, rubles: null},
};
const dayInMs = 86400000;
const formatNumber = new Intl.NumberFormat('ru-RU', {useGrouping: 'always'});
const formatDate = new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});

export const findFriend = id => friends.find(friend => friend.id === id);
export const findPlan = days => plans.find(plan => plan.days === days);
export const giftSender = order => order.anonymous ? null
  : findFriend(order.senderId ?? (order.friendId === 'sonya' ? 'misha' : 'sonya'));

export function price(amount, method) {
  if (method === 'rub') return formatNumber.format(amount) + ' ₽';
  const last = amount % 10;
  const unit = amount % 100 >= 11 && amount % 100 <= 14 ? 'Блинкоинов'
    : last === 1 ? 'Блинкоин' : last >= 2 && last <= 4 ? 'Блинкоина' : 'Блинкоинов';
  return formatNumber.format(amount) + ' ' + unit;
}

export function dateText(date) {
  return formatDate.format(new Date(date)).replace(/ г\.$/, '');
}

function addDays(date, days) {
  return new Date(Date.parse(date) + days * dayInMs).toISOString().slice(0, 10);
}

export function initialState() {
  return {
    scenario: 'rub', draft: {...EMPTY_DRAFT}, balance: 240,
    salesClosed: false, activeId: null, orders: {}, packPayments: {}, readMessages: {},
  };
}

function withOrder(state, order) {
  return {...state, orders: {...state.orders, [order.id]: order}};
}

function withPackPayment(state, payment) {
  return {...state, packPayments: {...state.packPayments, [payment.id]: payment}};
}

function settleGift(state, order, nextAt = null) {
  const balance = state.balance - (order.method === 'coins' ? order.amount : 0);
  return withOrder({...state, balance}, {
    ...order, status: nextAt === null ? 'sent' : 'sending', charges: 1, error: null, nextAt,
  });
}

function payCoinGift(state, order) {
  if (state.balance < order.amount) return withOrder(state, {...order, error: 'low'});
  return settleGift(state, {...order, attempts: order.attempts + 1});
}

function activatedVip(state, friendId) {
  return Object.values(state.orders).reduce((latest, order) => {
    if (order.status !== 'activated' || order.friendId !== friendId) return latest;
    return !latest || order.benefit.end > latest.end ? order.benefit : latest;
  }, null);
}

export function currentVip(state, friendId) {
  return activatedVip(state, friendId) ?? (Object.hasOwn(friendVip, friendId) ? friendVip[friendId] : null);
}

export function apply(state, event, now = Date.now()) {
  const order = Object.hasOwn(state.orders, event.id) ? state.orders[event.id] : null;
  const packPayments = state.packPayments ?? {};
  const packPayment = Object.hasOwn(packPayments, event.id) ? packPayments[event.id] : null;
  const settings = scenarios[state.scenario];
  const method = giftPaymentMethod(state.scenario);

  switch (event.type) {
    case 'reset':
      return initialState();
    case 'scenario':
      if (!Object.hasOwn(scenarios, event.scenario)) return state;
      return {
        ...state, scenario: event.scenario, balance: scenarios[event.scenario].low ? 10 : 240,
        draft: {...EMPTY_DRAFT}, activeId: null, salesClosed: false,
      };
    case 'read-messages': {
      const unread = Object.values(state.orders).filter(candidate => delivered(candidate) && candidate.friendId === event.friendId && !state.readMessages?.[candidate.id]);
      if (!unread.length) return state;
      const readMessages = {...state.readMessages};
      for (const message of unread) readMessages[message.id] = true;
      return {...state, readMessages};
    }
    case 'select-friend':
      if (!findFriend(event.friendId)) return state;
      return {...state, activeId: delivered(state.orders[state.activeId]) ? null : state.activeId,
        draft: {...state.draft, friendId: event.friendId}};
    case 'select-plan':
      return findPlan(event.days) ? {...state, draft: {...state.draft, days: event.days}} : state;
    case 'select-anonymous':
      return {...state, draft: {...state.draft, anonymous: event.checked === true}};
    case 'select-message':
      return typeof event.message === 'string' && event.message.length <= GIFT_MESSAGE_LIMIT
        ? {...state, draft: {...state.draft, message: event.message}} : state;
    case 'close-sales':
      return {...state, salesClosed: true};
    case 'top-up': {
      if (event.coins !== undefined && !coinPacks.some(pack => pack.coins === event.coins)) return state;
      const balance = state.balance + (event.coins ?? 240);
      return Number.isSafeInteger(balance) ? {...state, balance} : state;
    }
    case 'open-pack-payment': {
      if (!event.id || packPayment || order || !coinPacks.some(pack => pack.coins === event.coins)) return state;
      const gift = Object.hasOwn(state.orders, event.giftId) ? state.orders[event.giftId] : null;
      if (event.giftId && (state.salesClosed || gift?.method !== 'coins' || gift.status !== 'unpaid')) return state;
      return withPackPayment(state, {id: event.id, giftId: gift?.id ?? null, coins: event.coins,
        failFirst: Boolean(settings.failPackFirst), status: 'unpaid', attempts: 0});
    }
    case 'pay-pack': {
      if (packPayment?.status !== 'unpaid') return state;
      const gift = state.orders[packPayment.giftId];
      if (packPayment.giftId && (state.salesClosed || gift?.status !== 'unpaid')) return state;
      const attempted = {...packPayment, attempts: packPayment.attempts + 1};
      if (attempted.failFirst && attempted.attempts === 1) {
        return withPackPayment(state, {...attempted, status: 'failed'});
      }
      const credited = apply(state, {type: 'top-up', coins: attempted.coins}, now);
      if (credited === state) return state;
      const paid = withPackPayment(credited, {...attempted, status: 'paid'});
      return gift ? payCoinGift(paid, gift) : paid;
    }
    case 'retry-payment':
      if (packPayment?.status === 'failed') return withPackPayment(state, {...packPayment, status: 'unpaid'});
      return order?.status === 'unpaid' && order.error === 'payment'
        ? withOrder(state, {...order, error: null}) : state;
    case 'resume-coins': {
      if (order?.method !== 'coins' || order.status !== 'unpaid' || state.salesClosed) return state;
      const {friendId, days, anonymous, message} = state.draft;
      if (state.activeId === order.id && method === 'coins' && friendId === order.friendId && days === order.days
          && (anonymous ?? false) === (order.anonymous ?? false) && (message ?? '').trim() === (order.message ?? '')) return state;
      return {
        ...state,
        scenario: method === 'coins' ? state.scenario : 'coins',
        activeId: order.id,
        draft: {friendId: order.friendId, days: order.days, anonymous: order.anonymous ?? false, message: order.message ?? ''},
      };
    }
    case 'checkout':
    case 'create': {
      const {friendId, days} = state.draft;
      const plan = findPlan(days);
      if (state.salesClosed || !findFriend(friendId) || !plan || !event.id || order || packPayment) return state;
      const current = state.orders[state.activeId];
      const anonymous = state.draft.anonymous === true;
      const message = state.draft.message?.trim() ?? '';
      const autoPay = event.type === 'checkout' && method === 'coins';
      const sameGift = current?.friendId === friendId && current.days === days && current.method === method;
      const sameDetails = sameGift && anonymous === (current.anonymous ?? false) && message === (current.message ?? '');
      if (sameGift && current.status === 'unpaid') {
        const gift = sameDetails ? current : {...current, anonymous, message};
        if (autoPay) return payCoinGift(state, gift);
        return sameDetails ? state : withOrder(state, gift);
      }
      if (autoPay && sameDetails) return state;
      const existingVip = currentVip(state, friendId) ?? (settings.recurring ? EXISTING_VIP : null);
      const next = {...state, activeId: event.id};
      const gift = {
        id: event.id, friendId, days, method, amount: plan[method],
        anonymous, message, senderId: friendId === 'sonya' ? 'misha' : 'sonya',
        failFirst: Boolean(settings.failFirst), existingVip, status: 'unpaid',
        attempts: 0, charges: 0, error: null, nextAt: null,
      };
      return autoPay ? payCoinGift(next, gift) : withOrder(next, gift);
    }
    case 'pay':
      if (state.salesClosed || order?.status !== 'unpaid') return state;
      if (order.method === 'coins' && state.balance < order.amount) {
        return withOrder(state, {...order, error: 'low'});
      }
      return withOrder(state, {
        ...order, attempts: order.attempts + 1, status: 'pending',
        error: null, nextAt: now + 900,
      });
    case 'activate':
      if (order?.status !== 'sent') return state;
      return withOrder(state, {...order, status: 'activating', nextAt: now + (order.existingVip?.charge ? 1100 : 700)});
    case 'refund':
      if (order?.status !== 'sent') return state;
      return withOrder(state, {...order, status: 'refunding', nextAt: now + 2200});
    case 'advance': {
      if (!order?.nextAt || now < order.nextAt) return state;
      switch (order.status) {
        case 'pending':
          if (order.failFirst && order.attempts === 1) {
            return withOrder(state, {...order, status: 'unpaid', error: 'payment', nextAt: null});
          }
          if (order.method === 'coins' && state.balance < order.amount) {
            return withOrder(state, {...order, status: 'unpaid', error: 'low', nextAt: null});
          }
          return settleGift(state, order, now + 900);
        case 'sending':
          return withOrder(state, {...order, status: 'sent', nextAt: null});
        case 'activating': {
          const vip = activatedVip(state, order.friendId) ?? order.existingVip;
          const end = addDays(vip?.end ?? DEMO_TODAY, order.days);
          const charge = vip?.charge ? addDays(vip.charge, order.days) : null;
          const benefit = {end, charge, period: vip?.period ?? null, rubles: vip?.rubles ?? null};
          return withOrder(state, {...order, status: 'activated', benefit, nextAt: null});
        }
        case 'refunding':
          return withOrder({...state, balance: state.balance + (order.method === 'coins' ? order.amount : 0)}, {
            ...order, status: 'refunded', nextAt: null,
          });
        default:
          return state;
      }
    }
    default:
      return state;
  }
}
