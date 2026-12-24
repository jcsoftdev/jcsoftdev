export function required(label: string) {
  return ({ value }: { value: string }) =>
    value.trim() === '' ? `${label} is required` : undefined;
}

export function slug({ value }: { value: string }) {
  if (value.trim() === '') return 'Slug is required';
  if (!/^[a-z0-9-]+$/.test(value)) {
    return 'Slug may only contain lowercase letters, numbers, and hyphens';
  }
  return undefined;
}

export function email({ value }: { value: string }) {
  if (value.trim() === '') return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Enter a valid email address';
  return undefined;
}

const MIN_PASSWORD_LENGTH = 12;

export function newPassword({ value }: { value: string }) {
  return value.length < MIN_PASSWORD_LENGTH
    ? `Use at least ${MIN_PASSWORD_LENGTH} characters`
    : undefined;
}
