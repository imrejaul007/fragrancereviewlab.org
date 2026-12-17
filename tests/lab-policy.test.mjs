import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMeasurement,parseLabDecision} from '../lib/lab-policy.mjs';
const base={report:'1',metric:'Density',method:'Fixture standard v1',date:'2025-01-02',kind:'numeric',value:'0.9800',unit:'g/mL',uncertainty:'0.0010',
  replicates:'3',instrument:'Fixture instrument',calibration:'Calibration checked for test fixture.',conditions:'Fixture conditions, recorded temperature.',controls:'Fixture control sample.',limitations:'Synthetic values are not real results.',proof:'FIXTURE_01'};
const parse=(v={})=>parseMeasurement({...base,...v},'2025-01-03');
test('retain exact numeric text, sign, precision, and uncertainty',()=>{
  assert.equal(parse().value,'0.9800');
  assert.equal(parse().uncertainty,'0.0010');
  assert.equal(parse({value:'-1.0'}).value,'-1.0');
  assert.equal(parse({value:'0'}).value,'0');
});
test('non-detect requires stated limit, not a fabricated zero',()=>{
  const d=parse({kind:'not-detected',value:'',uncertainty:'',limit:'0.01'});
  assert.equal(d.value,null);assert.equal(d.limit,'0.01');
  assert.throws(()=>parse({kind:'not-detected',value:'0',uncertainty:'',limit:'0.01'}));
  assert.throws(()=>parse({kind:'not-detected',value:'',uncertainty:'',limit:''}));
});
test('qualitative, invalid units, dates, replicate counts and numeric formats',()=>{
  assert.equal(parse({kind:'qualitative',value:'',uncertainty:'',unit:'',qualitative:'Stable appearance'}).qualitative,'Stable appearance');
  for(const v of [{kind:'qualitative',qualitative:'Stable'},{unit:''},{value:'NaN'},{value:'1e3'},{date:'2025-01-32'},{date:'2025-01-04'},{replicates:'0'},{uncertainty:'-1'},{proof:'https://example.org'}])assert.throws(()=>parse(v));
});
test('review requires explicit independence and rationale',()=>{
  const d={measurement:'1',outcome:'source-confirmed',rationale:'Checked original report scope in a test fixture.',independent:'on'};
  assert.equal(parseLabDecision(d).outcome,'source-confirmed');
  assert.throws(()=>parseLabDecision({...d,independent:''}));
  assert.throws(()=>parseLabDecision({...d,outcome:'pass'}));
});
