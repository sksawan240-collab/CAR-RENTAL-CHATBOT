import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluatePasswordStrength,
  validateEmail,
  validatePhone,
  validateRegisterForm,
} from './validation';

test('evaluatePasswordStrength scores weak and strong passwords accurately', () => {
  assert.equal(evaluatePasswordStrength('').score, 0);
  assert.equal(evaluatePasswordStrength('abc').score, 1);
  assert.equal(evaluatePasswordStrength('Abcdef12').score, 3);
  assert.equal(evaluatePasswordStrength('Abcdef12!').score, 4);
  assert.equal(evaluatePasswordStrength('Abcdef12!').label, 'Strong');
});

test('validateEmail and validatePhone catch invalid inputs', () => {
  assert.ok(validateEmail('not-an-email'));
  assert.equal(validateEmail('driver@drivenest.io'), null);
  assert.ok(validatePhone('123'));
  assert.equal(validatePhone('+91 98765 43210'), null);
});

test('validateRegisterForm verifies password confirmation match', () => {
  const errs = validateRegisterForm({
    fullName: 'Aarav Sharma',
    email: 'aarav@example.com',
    phone: '+91 9876543210',
    password: 'Password1!',
    confirmPassword: 'Password2!',
  });
  assert.equal(errs.confirmPassword, 'Passwords do not match.');

  const ok = validateRegisterForm({
    fullName: 'Aarav Sharma',
    email: 'aarav@example.com',
    phone: '+91 9876543210',
    password: 'Password1!',
    confirmPassword: 'Password1!',
  });
  assert.deepEqual(ok, {});
});
