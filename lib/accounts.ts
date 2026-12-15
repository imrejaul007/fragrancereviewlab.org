export const contact = () =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.CONTACT_EMAIL ?? '')
    ? process.env.CONTACT_EMAIL
    : null;
export const mailReady = () =>
  !!(
    contact() &&
    process.env.MAIL_WEBHOOK_URL?.startsWith('https://') &&
    process.env.MAIL_WEBHOOK_SECRET
  );
export const registrationOpen = () =>
  process.env.REGISTRATION_ENABLED === 'true' &&
  process.env.PRIVACY_APPROVED === 'true' &&
  mailReady();
export const communityOpen = () =>
  process.env.COMMUNITY_ENABLED === 'true' &&
  process.env.PRIVACY_APPROVED === 'true' &&
  mailReady();
