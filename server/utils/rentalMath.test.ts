import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRentalQuote,
  generateReferenceCode,
  sanitizeNoSqlInput,
  buildSmartSuggestions,
} from './rentalMath';

test('calculateRentalQuote computes minimum 1 day and comprehensive insurance', () => {
  const sameDay = calculateRentalQuote({
    pricePerDay: 2400,
    depositAmount: 5000,
    pickupDate: '2026-12-01T10:00:00Z',
    returnDate: '2026-12-01T14:00:00Z',
    insurancePlan: 'Basic',
  });
  assert.equal(sameDay.totalDays, 1);
  assert.equal(sameDay.baseRentalCost, 2400);
  assert.equal(sameDay.insuranceCost, 0);
  assert.equal(sameDay.totalAmount, 2400);

  const threeDays = calculateRentalQuote({
    pricePerDay: 2500,
    depositAmount: 5000,
    pickupDate: '2026-12-01T10:00:00Z',
    returnDate: '2026-12-04T10:00:00Z',
    insurancePlan: 'Comprehensive',
  });
  assert.equal(threeDays.totalDays, 3);
  assert.equal(threeDays.baseRentalCost, 7500);
  assert.equal(threeDays.insuranceCost, 1050);
  assert.equal(threeDays.totalAmount, 8550);
});

test('calculateRentalQuote rejects return date earlier than pickup date', () => {
  assert.throws(
    () =>
      calculateRentalQuote({
        pricePerDay: 2000,
        depositAmount: 4000,
        pickupDate: '2026-12-05T10:00:00Z',
        returnDate: '2026-12-02T10:00:00Z',
      }),
    /Return date must be on or after pickup date/
  );
});

test('sanitizeNoSqlInput removes $ operators and dotted keys', () => {
  const dirty = {
    email: 'test@example.com',
    password: { $ne: '' },
    'nested.key': 'evil',
    items: [{ $gt: 0, safe: 'ok' }],
  };
  const clean = sanitizeNoSqlInput(dirty) as Record<string, unknown>;
  assert.equal(clean.email, 'test@example.com');
  assert.deepEqual(clean.password, {});
  assert.equal('nested.key' in clean, false);
  assert.deepEqual(clean.items, [{ safe: 'ok' }]);
});

test('generateReferenceCode produces formatted unique codes', () => {
  const bk = generateReferenceCode('DN-BK');
  const tk = generateReferenceCode('DN-TK');
  assert.match(bk, /^DN-BK-\d{6}-[A-F0-9]{6}$/);
  assert.match(tk, /^DN-TK-\d{6}-[A-F0-9]{6}$/);
  assert.notEqual(bk, tk);
});

test('buildSmartSuggestions returns relevant follow-up options', () => {
  const carSug = buildSmartSuggestions({ hasCars: true });
  assert.equal(carSug.length, 3);
  assert.ok(carSug.some((s) => s.toLowerCase().includes('document')));
});
