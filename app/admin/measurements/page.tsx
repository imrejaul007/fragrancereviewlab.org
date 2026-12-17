import Link from 'next/link';
import {redirect} from 'next/navigation';
import {user} from '../../../lib/auth';
import {queue,type Filters} from '../queue';
import {resultKinds} from '../../../lib/lab-policy.mjs';
import {saveMeasurement,decideMeasurement} from './actions';
export const dynamic='force-dynamic';
export const metadata={title:'Laboratory measurements',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Filters>}){
 const me=await user();if(!me||me.role==='consumer')redirect('/account');
 const p=await searchParams;
 const report=typeof p.report==='string'&&/^[1-9]\d{0,17}$/.test(p.report)?p.report:null;
 const {items,nav}=await queue('/admin/measurements',p,'measurements','laboratory measurements',
   `SELECT m.*,r.title,r.status AS report_status,s.sample_code,s.batch,coalesce(d.outcome,'pending') AS outcome,d.rationale
    FROM lab_measurements m JOIN investigation_reports i ON i.record_id=m.report_id JOIN records r ON r.id=i.record_id
    JOIN samples s ON s.id=i.sample_id
    LEFT JOIN LATERAL(SELECT outcome,rationale FROM lab_measurement_decisions WHERE measurement_id=m.id ORDER BY id DESC LIMIT 1)d ON true
    WHERE ($1::bigint IS NULL OR m.report_id=$1) ORDER BY m.id DESC`,[report]);
 const {items:reports,nav:reportNav}=await queue('/admin/measurements',p,'reports','draft reports',
   "SELECT i.record_id,r.title,s.sample_code,s.batch FROM investigation_reports i JOIN records r ON r.id=i.record_id AND r.status='draft' JOIN samples s ON s.id=i.sample_id WHERE i.author_id=$1 ORDER BY i.record_id DESC",[me.id]);
 return <>
   <Link href="/admin">Editorial workspace</Link> · <Link href="/admin/research">Sample and report registration</Link>
   <h1>Laboratory measurements</h1>
   <p>Record actual observed results only. Use the laboratory's method, exact measured value and units; distinguish a non-detect from zero and record the stated detection limit. These are private evidence records, not automatic safety, compliance or quality decisions. A draft with attached measurements cannot be released until each has current independent source confirmation.</p>
   {p.message&&<p role="status">{p.message}</p>}
   {me.role==='editor'&&<section id="reports">
     <h2>Attach a measured result</h2>{reportNav}
     <form action={saveMeasurement}>
       <label>Your sample-linked draft report<select name="report" required><option value="">Choose</option>{reports.map(r=><option key={r.record_id} value={r.record_id}>{r.title} · {r.sample_code} · {r.batch} (#{r.record_id})</option>)}</select></label>
       <label>Metric or endpoint<input name="metric" required maxLength={160}/></label>
       <label>Method and version reference<input name="method" required maxLength={300}/></label>
       <label>Measurement date<input name="date" type="date" required/></label>
       <label>Result qualifier<select name="kind" required>{resultKinds.map(k=><option key={k}>{k}</option>)}</select></label>
       <label>Exact numeric value, if applicable<input name="value" inputMode="decimal"/></label>
       <label>Unit, as reported<input name="unit" maxLength={40}/></label>
       <label>Qualitative observation (only for qualitative result)<textarea name="qualitative" maxLength={500}/></label>
       <label>Reported uncertainty (numeric only, same unit)<input name="uncertainty" inputMode="decimal"/></label>
       <label>Reported detection limit (required for not-detected)<input name="limit" inputMode="decimal"/></label>
       <label>Actual replicate count<input name="replicates" type="number" min={1} max={1000} required/></label>
       <label>Instrument or panel identifier<input name="instrument" required maxLength={200}/></label>
       <label>Calibration or competency evidence<textarea name="calibration" required minLength={10} maxLength={500}/></label>
       <label>Measurement conditions<textarea name="conditions" required minLength={20} maxLength={2000}/></label>
       <label>Controls and reference materials<textarea name="controls" required minLength={10} maxLength={1000}/></label>
       <label>Limitations and uncertainty scope<textarea name="limitations" required minLength={20} maxLength={1000}/></label>
       <label>Opaque case reference (no private URL or personal data)<input name="proof" required maxLength={64} pattern="[A-Za-z0-9_\-]{6,64}"/></label>
       <button>Save measured result</button>
     </form>
   </section>}
   <section id="measurements"><h2>Measurement register</h2>
     <form method="get"><label>Report ID<input name="report" defaultValue={report??''} pattern="[1-9][0-9]{0,17}"/></label><button>Filter</button></form>
     {nav}{!items.length&&<p>No measurements in this selection.</p>}
     {items.map(r=><article key={r.id}>
       <h3>{r.metric} · {r.title}</h3>
       <p>Report #{r.report_id} · {r.sample_code} · {r.batch} · {new Date(r.measured_on).toISOString().slice(0,10)} · {r.outcome}</p>
       <p>Result: {r.result_kind} {r.measured_value??r.qualitative_result??''} {r.unit??''} · Uncertainty: {r.uncertainty??'not recorded'} · Detection limit: {r.detection_limit??'not recorded'}</p>
       <dl><dt>Method</dt><dd>{r.method_reference}</dd><dt>Replicates</dt><dd>{r.replicate_count}</dd><dt>Instrument</dt><dd>{r.instrument}</dd><dt>Calibration</dt><dd>{r.calibration}</dd><dt>Conditions</dt><dd>{r.conditions}</dd><dt>Controls</dt><dd>{r.controls}</dd><dt>Limitations</dt><dd>{r.limitations}</dd><dt>Private case reference</dt><dd>{r.proof_ref}</dd></dl>
       {r.rationale&&<p>Decision rationale: {r.rationale}</p>}
       {me.role==='reviewer'&&String(r.author_id)!==String(me.id)&&r.outcome!=='withdrawn'&&(
          r.report_status==='published'?<p>Withdraw the published report in the editorial decisions workspace before withdrawing its measurement.</p>:
          <form action={decideMeasurement}>
           <input type="hidden" name="measurement" value={r.id}/>
           <label>Decision<select name="outcome" required><option value="">Choose</option>{(r.outcome==='pending'?['source-confirmed','insufficient']:['withdrawn']).map(v=><option key={v}>{v}</option>)}</select></label>
           <label>Independent rationale<textarea name="rationale" required minLength={30} maxLength={2000}/></label>
           <label><input type="checkbox" name="independent" required/> I inspected the original report, units, conditions and limitations and have no conflict.</label>
           <button>Record decision</button>
          </form>
       )}
     </article>)}
   </section>
 </>;
}
