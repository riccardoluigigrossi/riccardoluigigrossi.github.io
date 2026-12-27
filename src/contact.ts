// Where to write: the homepage's Connect section and the locked projects' pages.
export const EMAIL = 'riccardoluigigrossi@gmail.com';

// An email to me with the subject already filled in.
export function mailto(subject: string): string {
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;
}
