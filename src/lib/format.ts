export function normalizeIndianWhatsApp(value: string | null | undefined): string {
  const digits = (value ?? '').replace(/\D/g, '');
  const match = /^(?:0091|91|0)?([6-9]\d{9})$/.exec(digits);
  return match ? `91${match[1]}` : '';
}

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatInrPaise(paise: number): string {
  return inr.format(paise / 100);
}

export function sanitizePublicDescription(description: string | null | undefined): string | null {
  if (!description) return null;
  const cleaned = description
    .replace(/\s*Upload the real cover and PDF before publishing\.?/gi, '')
    .trim();
  return cleaned || null;
}
