import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apply, dateText, initialState, plans, price, scenarios} from '../src/model.mjs';
import {tailFrameAt, tailPlacement} from '../src/map-tail.mjs';

function trial(scenario = 'rub', days = 90, friendId = 'sonya') {
  let state = initialState();
  let time = 1000;
  return {
    event(type, details = {}) {
      state = apply(state, {type, id: 'sample', ...details}, time);
      return this;
    },
    tick(ms = 1200) {
      time += ms;
      state = apply(state, {type: 'advance', id: 'sample'}, time);
      return this;
    },
    get state() {return state;},
    get order() {return state.orders.sample;},
    setup() {
      return this.event('scenario', {scenario}).event('select-friend', {friendId})
        .event('select-plan', {days}).event('create');
    },
  }.setup();
}

test('four paid terms and localized prices', () => {
  assert.deepEqual(plans.map(plan => [plan.days, plan.rub, plan.coins]), [
    [30, 199, 25], [90, 499, 65], [180, 899, 110], [360, 1499, 200],
  ]);
  assert.equal(price(1, 'coins'), '1 Блинкоин');
  assert.equal(price(12, 'coins'), '12 Блинкоинов');
  assert.equal(dateText('2027-04-12'), '12 апреля 2027');
});

test('new gifts use rubles only in CloudPayments scenarios', () => {
  for (const [scenario, {cloudPayments}] of Object.entries(scenarios)) {
    const {order} = trial(scenario);
    assert.equal(order.method, cloudPayments ? 'rub' : 'coins', scenario);
    assert.equal(order.amount, cloudPayments ? 499 : 65, scenario);
  }
});

test('failed payment retries one order and charges once', () => {
  const demo = trial('failure');
  demo.event('pay').event('pay');
  assert.equal(demo.order.status, 'pending');
  demo.tick();
  assert.equal(demo.order.error, 'payment');
  assert.equal(demo.order.charges, 0);
  demo.event('create', {id: 'other'}).event('pay').event('pay').tick();
  assert.deepEqual(Object.keys(demo.state.orders), ['sample']);
  assert.equal(demo.order.status, 'sending');
  demo.tick().event('pay').tick();
  assert.equal(demo.order.status, 'sent');
  assert.equal(demo.order.attempts, 2);
  assert.equal(demo.order.charges, 1);
});

test('pack retry credits coins once and completes the same gift only once', () => {
  const demo = trial('lowFailure', 180);
  demo.event('checkout', {id: 'first-tap'});
  assert.equal(demo.order.status, 'unpaid');
  assert.equal(demo.order.error, 'low');
  assert.equal(demo.state.balance, 10);
  demo.event('top-up', {coins: 20});
  assert.equal(demo.state.balance, 10);
  const payment = {id: 'pack', giftId: 'sample', coins: 100};
  demo.event('open-pack-payment', payment).event('pay-pack', payment).event('pay-pack', payment);
  assert.equal(demo.state.packPayments.pack.status, 'failed');
  assert.equal(demo.state.balance, 10);
  assert.equal(demo.order.charges, 0);
  demo.event('retry-payment', payment).event('pay-pack', payment).event('pay-pack', payment)
    .event('checkout', {id: 'repeated-tap'});
  assert.deepEqual(Object.keys(demo.state.orders), ['sample']);
  assert.equal(demo.state.packPayments.pack.status, 'paid');
  assert.equal(demo.state.packPayments.pack.attempts, 2);
  assert.equal(demo.order.charges, 1);
  assert.equal(demo.state.balance, 0);
  assert.equal(demo.order.status, 'sent');
});

test('a pack smaller than the shortfall leaves its coins on the balance', () => {
  const demo = trial('low', 180);
  const payment = {id: 'small', giftId: 'sample', coins: 10};
  demo.event('open-pack-payment', payment).event('pay-pack', payment).event('pay-pack', payment);
  assert.equal(demo.state.packPayments.small.status, 'paid');
  assert.equal(demo.state.balance, 20);
  assert.equal(demo.order.status, 'unpaid');
  assert.equal(demo.order.charges, 0);
});

test('coin checkout creates and delivers a funded gift in one action', () => {
  let state = apply(initialState(), {type: 'scenario', scenario: 'coins'});
  state = apply(state, {type: 'select-friend', friendId: 'sonya'});
  state = apply(state, {type: 'select-message', message: 'с новым годом'});
  state = apply(state, {type: 'checkout', id: 'gift'}, 1000);
  assert.equal(state.activeId, 'gift');
  assert.equal(state.orders.gift.message, 'с новым годом');
  assert.equal(state.orders.gift.status, 'sent');
  assert.equal(apply(state, {type: 'checkout', id: 'duplicate'}, 1001), state);
  assert.equal(state.orders.gift.charges, 1);
  assert.equal(state.balance, 215);
  assert.equal(apply(state, {type: 'checkout', id: 'duplicate'}, 2201), state);
  state = apply(state, {type: 'select-friend', friendId: 'sonya'});
  state = apply(state, {type: 'checkout', id: 'another-gift'}, 2202);
  assert.equal(state.orders['another-gift'].status, 'sent');
  assert.equal(state.balance, 190);
});

test('refund wins before activation and returns coins only once', () => {
  const demo = trial('coins');
  demo.event('pay').tick().tick().event('refund').event('activate');
  assert.equal(demo.order.status, 'refunding');
  assert.equal(demo.state.balance, 175);
  demo.tick();
  assert.equal(demo.order.status, 'refunding');
  demo.tick().event('activate').event('refund').tick();
  assert.equal(demo.order.status, 'refunded');
  assert.equal(demo.state.balance, 240);
  assert.equal(demo.order.benefit, undefined);
});

test('closing sales blocks unpaid orders regardless of payment method', () => {
  for (const scenario of ['rub', 'coins', 'failure', 'low']) {
    const demo = trial(scenario);
    demo.event('close-sales').event('pay').tick();
    assert.equal(demo.order.status, 'unpaid');
    assert.equal(demo.order.attempts, 0);
    assert.equal(demo.order.charges, 0);
    assert.equal(demo.state.balance, scenario === 'low' ? 10 : 240);
  }
});

test('payment started while sales were open can settle after closing', () => {
  const demo = trial('coins');
  demo.event('pay').event('close-sales').tick().tick();
  assert.equal(demo.order.status, 'sent');
  assert.equal(demo.order.charges, 1);
  assert.equal(demo.state.balance, 175);
});

test('activation wins, persists and can apply after sales close', () => {
  const demo = trial('rub', 90, 'tim');
  demo.event('pay').tick().tick().event('close-sales').event('create', {id: 'blocked'}).event('activate').event('refund');
  assert.equal(demo.order.status, 'activating');
  demo.tick().event('activate').tick().event('refund');
  assert.deepEqual(Object.keys(demo.state.orders), ['sample']);
  assert.equal(demo.order.status, 'activated');
  assert.deepEqual(demo.order.benefit, {end: '2027-03-20', charge: null, period: null, rubles: null});
});

test('new billing date appears only after confirmation, 30-day cycle and price remain', () => {
  const demo = trial('renewal', 90, 'tim');
  demo.event('pay').tick().tick().event('activate');
  assert.equal(demo.order.benefit, undefined);
  assert.deepEqual(demo.order.existingVip, {end: '2027-01-12', charge: '2027-01-12', period: 30, rubles: 199});
  demo.tick();
  assert.deepEqual(demo.order.benefit, {end: '2027-04-12', charge: '2027-04-12', period: 30, rubles: 199});
});

test('choosing a friend with active VIP preserves their renewal setting in either currency', () => {
  const renewing = trial('rub', 90, 'misha');
  renewing.event('pay').tick().tick().event('activate').tick();
  assert.deepEqual(renewing.order.benefit, {end:'2027-04-12', charge:'2027-04-12', period:30, rubles:199});

  const prepaid = trial('coins', 30, 'lera');
  prepaid.event('pay').tick().tick().event('activate').tick();
  assert.deepEqual(prepaid.order.benefit, {end:'2027-02-23', charge:null, period:null, rubles:null});
});

test('editing an unpaid gift preserves its id and snapshots delivery details at payment', () => {
  const demo = trial('failure', 30, 'tim');
  const message = 'я'.repeat(69) + '👨‍👩‍👧‍👦';
  demo.event('pay').tick();
  demo.event('select-anonymous', {checked:true})
    .event('select-message', {message})
    .event('select-message', {message:message + '!'})
    .event('create', {id:'other'});
  assert.deepEqual(Object.keys(demo.state.orders), ['sample']);
  assert.equal(demo.order.attempts,1);
  assert.equal(demo.order.message,message);
  assert.equal(demo.order.anonymous,true);
  demo.event('pay').event('select-message', {message:'другой заказ'}).tick().tick();
  assert.equal(demo.order.message,message);
  assert.equal(demo.order.status,'sent');
});

test('the native map tail uses a two-second atlas and relative bearing', () => {
  const sample = {speed:15, speedAge:59.999, heading:90};
  const position = tailPlacement(sample);
  assert(Math.abs(position.width - 63.84) < 1e-9);
  assert(Math.abs(position.height - 95.76) < 1e-9);
  assert.equal(position.angle, 90);
  assert.equal(tailPlacement({...sample, heading:270}).angle, 270);
  assert.equal(tailPlacement({...sample, mapBearing:110}).angle, 340);
  for (const changes of [{speed:14.99},{speedAge:60},{heading:-1},{tier:'minimal'}]) {
    assert.equal(tailPlacement({...sample, ...changes}), null);
  }
  assert.deepEqual([0,17,1000,1999,2000,2017].map(tailFrameAt), [0,1,60,119,0,1]);
});
