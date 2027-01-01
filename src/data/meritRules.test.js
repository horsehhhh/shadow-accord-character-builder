import { applyGiftedKinfolkGrant, countProgressiveMerits, lastKinfolkAdjustedMeritPurchase, lastKinfolkPurchase } from './meritRules';

const definitions = [
  { merit_id: 'kinfolk', special_notes: 'Does not increase cost of future merits' },
  { merit_id: 'delirium', special_notes: 'Does not increase cost of future merits' },
  { merit_id: 'healthy' },
  { merit_id: 'artisan', can_purchase_multiple: 'true' },
];

test('Kinfolk counts toward future merits without counting other flat-cost merits', () => {
  expect(countProgressiveMerits({ kinfolk: true, delirium: true, healthy: true, artisan: 2 }, definitions)).toBe(4);
});

test('missing and unowned merits do not count', () => {
  expect(countProgressiveMerits({ kinfolk: false, unknown: true }, definitions)).toBe(0);
});

test('finds the newest adjusted purchase that has not already been refunded', () => {
  const history = [
    { type: 'merit', cost: 0 },
    { type: 'merit', cost: 3, kinfolkAdjusted: true },
    { type: 'merit', cost: 6, kinfolkAdjusted: true, refunded: true },
  ];
  expect(lastKinfolkAdjustedMeritPurchase(history)).toBe(1);
  expect(lastKinfolkAdjustedMeritPurchase([])).toBe(-1);
});

test('finds the recorded Kinfolk acquisition cost without using legacy history', () => {
  const history = [
    { type: 'merit', itemId: 'kinfolk', cost: 3 },
    { type: 'merit', itemId: 'kinfolk', cost: 0, kinfolkPurchase: true },
  ];
  expect(lastKinfolkPurchase(history)).toBe(1);
  expect(lastKinfolkPurchase([history[0]])).toBe(-1);
  expect(lastKinfolkPurchase([{ ...history[1], refunded: true }])).toBe(-1);
});

test('grants Kinfolk for free and removes only the automatic grant when switching', () => {
  const original = { merits: { healthy: true }, kinfolkTribe: 'fianna' };
  const granted = applyGiftedKinfolkGrant(original, 'kinfolk', definitions);
  expect(granted.merits).toEqual({ healthy: true, kinfolk: true });
  expect(granted.kinfolkGrantedAfterFreeMerit).toBe(true);
  expect(applyGiftedKinfolkGrant(granted, 'sorcerer', definitions)).toEqual({ merits: { healthy: true }, kinfolkTribe: null });
  expect(original.merits).toEqual({ healthy: true });
});

test('keeps an existing Kinfolk merit when changing subfaction', () => {
  const original = { merits: { kinfolk: true } };
  expect(applyGiftedKinfolkGrant(original, 'kinfolk', definitions)).toBe(original);
  expect(applyGiftedKinfolkGrant(original, 'sorcerer', definitions)).toBe(original);
});