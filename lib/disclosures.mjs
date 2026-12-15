// Explicit whitelist. Never enumerate or expose the server environment.
export function disclosures(env = process.env) {
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  const email = text(env.CONTACT_EMAIL);
  const contact = /^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)
    ? email
    : null;
  const operator = text(env.PUBLIC_OPERATOR);
  const jurisdiction = text(env.PUBLIC_JURISDICTION);
  const ownership = text(env.PUBLIC_OWNERSHIP);
  const funding = text(env.PUBLIC_FUNDING);
  const panel = text(env.PUBLIC_REVIEW_PANEL);
  const retention = text(env.PUBLIC_RETENTION);
  const common = Boolean(operator && jurisdiction && contact);
  return {
    contact,
    operator,
    jurisdiction,
    ownership,
    funding,
    panel,
    retention,
    governance: Boolean(
      common &&
      ownership &&
      funding &&
      panel &&
      env.GOVERNANCE_APPROVED === 'true',
    ),
    privacy: Boolean(common && retention && env.PRIVACY_APPROVED === 'true'),
  };
}
