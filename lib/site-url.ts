const rawSiteUrl =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : '') ||
  'https://boti-gest.vercel.app';

export const SITE_URL = rawSiteUrl.replace(/\/+$/, '');
