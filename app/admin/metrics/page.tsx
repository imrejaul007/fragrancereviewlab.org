import { user } from '../../../lib/auth';
import { query } from '../../../lib/db';
import { redirect } from 'next/navigation';
export const metadata = {
  title: 'Aggregate measurements',
  robots: { index: false, follow: false },
};
export default async function Page() {
  const me = await user();
  if (!me || me.role === 'consumer') redirect('/account');
  const rows = await query(
    "SELECT section,event,sum(total) AS total FROM daily_metrics WHERE day>=(now() AT TIME ZONE 'UTC')::date-27 GROUP BY section,event ORDER BY section,event",
  );
  return (
    <>
      <h1>Last 28 days</h1>
      <p>
        Opted-in event counts by section, including today in UTC. Search and
        review counts measure attempts. They do not identify visitors.
      </p>
      {rows.length ? (
        <table>
          <thead>
            <tr>
              <th>Section</th>
              <th>Action</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.section + r.event}>
                <td>{r.section}</td>
                <td>{r.event}</td>
                <td>{r.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No opted-in events recorded.</p>
      )}
      <a href="/admin">Editorial workspace</a>
    </>
  );
}
