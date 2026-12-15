// Scope notes are private and stored against the exact approved revision.
export function collectSourceChecks(sources, form) {
  const checked = sources.map(({ url }, i) => {
    const role = form.get('role-' + i);
    const note = String(form.get('scope-' + i) ?? '').trim();
    if (!['support','background','anecdote'].includes(role) ||
        note.length < 30 || note.length > 800)
      throw Error('Record a scope decision and supporting passage for each source');
    const host = new URL(url).hostname;
    if (/(^|\.)reddit\.com$/i.test(host) && role !== 'anecdote')
      throw Error('Community discussions must remain anecdotal');
    return { url, role, note };
  });
  if (!checked.some(item => item.role === 'support'))
    throw Error('At least one reference must support the specific guidance');
  return checked;
}
