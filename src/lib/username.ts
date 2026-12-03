export const USERNAME_EMAIL_DOMAIN = 'familya.local';

export function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

export function usernameToEmail(username: string) {
  return `${normalizeUsername(username)}@${USERNAME_EMAIL_DOMAIN}`;
}

export function emailToUsername(email: string | null | undefined) {
  if (!email) return '';
  return email.split('@')[0] ?? '';
}
