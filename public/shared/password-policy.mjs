// One validator for account creation, change and reset. Login still accepts historical passwords.
export const passwordHint = '请设置 8–128 位密码，包含英文字母和数字，最多 256 字节。';
export function validPassword(value) {
  return typeof value === 'string' && value.length <= 128 && [...value].length >= 8 &&
    /[A-Za-z]/.test(value) && /[0-9]/.test(value) && !/[\r\n]/.test(value) &&
    new TextEncoder().encode(value).byteLength <= 256;
}

if (typeof document !== 'undefined') {
  // Covers dynamically rendered registration, enrollment and teacher forms, too.
  document.addEventListener('input', event => {
    if (event.target.matches?.('input[autocomplete="new-password"]')) event.target.setCustomValidity('');
  }, true);
  document.addEventListener('submit', event => {
    for (const field of event.target.querySelectorAll('input[autocomplete="new-password"]:enabled')) {
      if ((!field.required && !field.value) || validPassword(field.value)) continue;
      event.preventDefault();
      event.stopImmediatePropagation();
      field.setCustomValidity(passwordHint);
      field.reportValidity();
      return;
    }
  }, true);
}
