// Run only in the approved private operator environment, after a recovery rehearsal.
// Input secrets never appear in command arguments or console output.
import pg from 'pg';
import {keyFromEnv} from '../lib/vault-crypto.mjs';
import {assertVaultOwner,inspectOrRotate,disposeEvidence} from '../lib/vault-lifecycle.mjs';
import {migrationManifest,schemaMatches} from '../lib/schema.mjs';

async function getInput(){
 if(process.stdin.isTTY)throw Error('Protected stdin required');
 let raw='';process.stdin.setEncoding('utf8');
 for await(const chunk of process.stdin){raw+=chunk;if(raw.length>4096)throw Error('Oversized input')}
 return JSON.parse(raw);
}
async function main(){
 const [op,...args]=process.argv.slice(2);
 const apply=args.length===1&&args[0]==='--apply';
 if(!['verify','rotate','dispose'].includes(op)||(!apply&&args.length)|| (op==='verify'&&apply))throw Error('Invalid command');
 if(!process.env.DATABASE_URL)throw Error('Database configuration required');
 if(apply&&process.env.FRL_VAULT_MAINTENANCE_APPROVED!=='true')throw Error('Approved maintenance window required');
 const d=op==='dispose'?await getInput():null;
 const oldKey=op==='dispose'?undefined:keyFromEnv();
 const nextKey=op==='rotate'?keyFromEnv(process.env.FRL_EVIDENCE_NEXT_KEY??''):undefined;
 const c=new pg.Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:5000,statement_timeout:30000});
 try{
  await c.connect();
  await c.query(apply?'BEGIN':'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  try{
   await c.query("SET LOCAL lock_timeout='5s'");
   await assertVaultOwner(c);
   if(!schemaMatches(migrationManifest(),(await c.query('SELECT name,checksum FROM frl_migrations ORDER BY name')).rows))throw Error('Migration mismatch');
   const receipt=op==='dispose'?await disposeEvidence(c,d,{apply}):await inspectOrRotate(c,{oldKey,nextKey,apply,caseRef:process.env.FRL_VAULT_CHANGE_REF});
   await c.query('COMMIT');
   console.log(JSON.stringify({operation:op,applied:apply,...receipt}));
  }catch(e){await c.query('ROLLBACK');throw e}
 }finally{oldKey?.fill(0);nextKey?.fill(0);await c.end()}
}
main().catch(()=>{console.error('Vault maintenance refused or failed. No success receipt issued. Verify private configuration, authorization, integrity and transaction outcome before retrying.');process.exitCode=1});
