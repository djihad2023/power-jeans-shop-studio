const ALGERIAN_PHONE_REGEX = /^(?:\+213|00213|0)[567]\d{8}$/;

export function normalizePhone(value) {
  return String(value || '').replace(/[\s\-().]/g, '');
}

export function isValidAlgerianPhone(value) {
  return ALGERIAN_PHONE_REGEX.test(normalizePhone(value));
}

export function validateCheckoutForm(form) {
  const errors = {};
  if (!form.fullName || form.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (!form.phone || !isValidAlgerianPhone(form.phone)) {
    errors.phone = 'Enter a valid Algerian mobile number (05, 06, or 07 + 8 digits).';
  }
  if (!form.commune || form.commune.trim().length < 2) {
    errors.commune = 'Please select your commune / city.';
  }
  if (!form.address || form.address.trim().length < 5) {
    errors.address = 'Please enter your detailed delivery address.';
  }
  if (!['home', 'office'].includes(form.deliveryMethod)) {
    errors.deliveryMethod = 'Please choose a delivery method.';
  }
  return errors;
}
