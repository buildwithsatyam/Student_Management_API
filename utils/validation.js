function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  throw error;
}

function text(value, field, max = 100) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    invalid(field + ' must contain 1 to ' + max + ' characters.');
  }
  return value.trim();
}

function emailAddress(value) {
  const email = text(value, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid('Enter a valid email address.');
  return email;
}

// Query strings contain text. Reject blank values, arrays and partial numbers.
function number(value, field, min, max, decimal = false) {
  const format = decimal ? /^\d+(\.\d{1,2})?$/ : /^\d+$/;
  const numeric = Number(typeof value === 'string' || typeof value === 'number' ? value : NaN);
  if (!Number.isFinite(numeric) || !format.test(String(value)) || numeric < min || numeric > max) {
    invalid(field + ' must be ' + (decimal ? 'a number with at most 2 decimal places' : 'an integer') +
      ' between ' + min + ' and ' + max + '.');
  }
  return numeric;
}

module.exports = { invalid, text, emailAddress, number };
