import { disclosures } from './disclosures.mjs';
export const contact = () => disclosures().contact;
export const mailReady = () =>
  !!(
    contact() &&
    process.env.MAIL_WEBHOOK_URL?.startsWith('https://') &&
    process.env.MAIL_WEBHOOK_SECRET
  );
export const registrationOpen = () =>
  process.env.REGISTRATION_ENABLED === 'true' &&
  disclosures().privacy &&
  mailReady();
export const communityOpen = () =>
  process.env.COMMUNITY_ENABLED === 'true' &&
  disclosures().privacy &&
  mailReady();
