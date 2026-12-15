import Link from 'next/link';
import { pageMeta } from '../../lib/metadata';
export const metadata = pageMeta(
  '/accessibility',
  'Accessibility and language access',
  'Keyboard navigation, alternatives to embedded reviews, translation limits and ways to report an accessibility issue.',
);
export default function Page() {
  return (
    <>
      <h1>Accessibility and language access</h1>
      <h2>Keyboard navigation</h2>
      <p>
        Use Tab to reach the skip link, then Enter to move to the main content.
        Tab and Shift+Tab move between controls. You can open a review directly
        on its FRL profile if an embedded widget is hard to use.
      </p>
      <h2>Reading and printing</h2>
      <p>
        Zoom with browser controls. The buyer checklist has a print layout. For
        translated introductions, check the language notice and review status
        before using the material.
      </p>
      <h2>Report a barrier</h2>
      <p>
        Tell us which page and action were affected, which browser or assistive
        technology you used and what would make it accessible. We have not
        completed a full accessibility assessment.
      </p>
      <Link href="/languages">Language options</Link> ·{' '}
      <Link href="/contact">Contact options</Link>
    </>
  );
}
