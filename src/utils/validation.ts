export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return { score: 0, label: 'Too weak', checks };
  }

  let points = 0;
  if (checks.minLength) points++;
  if (checks.hasUppercase) points++;
  if (checks.hasLowercase) points++;
  if (checks.hasNumber) points++;
  if (checks.hasSymbol) points++;

  if (!checks.minLength || points <= 1) return { score: 1, label: 'Weak', checks };
  if (points === 2 || points === 3) return { score: 2, label: 'Fair', checks };
  if (points === 4) return { score: 3, label: 'Good', checks };
  return { score: 4, label: 'Strong', checks };
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Enter a valid email address (e.g. name@domain.com).';
  }
  return null;
}

export function validatePhone(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed) return 'Phone number is required.';
  if (!/^[+\d\s()-]{7,20}$/.test(trimmed)) {
    return 'Enter a valid phone number (7–20 digits).';
  }
  return null;
}

export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Full name is required.';
  if (trimmed.length < 2) return 'Full name must be at least 2 characters.';
  return null;
}

export function validateRegisterForm(values: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const nameErr = validateFullName(values.fullName);
  if (nameErr) errors.fullName = nameErr;

  const emailErr = validateEmail(values.email);
  if (emailErr) errors.email = emailErr;

  const phoneErr = validatePhone(values.phone);
  if (phoneErr) errors.phone = phoneErr;

  const strength = evaluatePasswordStrength(values.password);
  if (!values.password) {
    errors.password = 'Password is required.';
  } else if (values.password.length > 72) {
    errors.password = 'Password must be 72 characters or fewer.';
  } else if (
    !strength.checks.minLength ||
    !strength.checks.hasUppercase ||
    !strength.checks.hasLowercase ||
    !strength.checks.hasNumber
  ) {
    errors.password = 'Use 8–72 characters with uppercase, lowercase, and a number.';
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}
