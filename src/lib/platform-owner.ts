export const PLATFORM_OWNER_EMAILS = [
  'melchiorganglo642@gmail.com',
  'melchiorganglo@gmail.com',
] as const;

export function isPlatformOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return PLATFORM_OWNER_EMAILS.includes(
    email.trim().toLowerCase() as (typeof PLATFORM_OWNER_EMAILS)[number]
  );
}

export const ESTABLISHMENT_SECTORS = [
  'Bar & Lounge',
  'Restaurant',
  'Maquis & Cave',
  'Hôtel & Complexe',
  'Dépôt de Boissons',
  'Épicerie & Supérette',
  'Autre',
] as const;
