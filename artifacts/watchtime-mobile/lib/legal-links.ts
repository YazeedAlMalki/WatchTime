/**
 * Public legal/support pages live on the website. The website is assumed to share
 * the API host (as in docs/DEPLOYMENT.md); set EXPO_PUBLIC_WEB_URL if it does not.
 */
export type LegalPath = '/privacy' | '/terms' | '/support' | '/credits';

export function getLegalUrl(path: LegalPath): string | null {
  const explicit = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
  if (explicit) return `${explicit}${path}`;
  const domain = process.env.EXPO_PUBLIC_DOMAIN?.trim();
  return domain ? `https://${domain}${path}` : null;
}
