// Non-mutating operational preflight for the dedicated deployed DB.
// Outputs only version, role names/flags and inventory, never credentials or data.
import pg from 'pg';
async function main(){
 if(!process.env.DATABASE_URL)throw Error('DATABASE_URL required');
 const c=new pg.Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:5000,statement_timeout:12000});
 await c.connect();
 try{
  await c.query('BEGIN READ ONLY');
  const {rows:[info]}=await c.query(`SELECT current_database() AS database,current_user AS role,
    pg_get_userbyid(d.datdba) AS owner,current_setting('server_version') AS version,
    r.rolsuper,r.rolcreatedb,r.rolcreaterole,r.rolreplication,r.rolbypassrls,r.rolinherit
    FROM pg_database d JOIN pg_roles r ON r.rolname=current_user WHERE d.datname=current_database()`);
  if(info.database!=='fragrance_review_lab')throw Error('Dedicated FRL database required');
  const {rows:relations}=await c.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
  const names=new Set(relations.map(x=>x.tablename));
  const counts={};
  for(const name of ['accounts','records','submissions','samples','assessments','research_tasks','source_observations','lab_measurements']){
   if(names.has(name)) counts[name]=(await c.query('SELECT count(*)::text AS n FROM public.'+name)).rows[0].n;
  }
  const migrations=names.has('frl_migrations')?(await c.query('SELECT name FROM frl_migrations ORDER BY name')).rows.map(x=>x.name):null;
  console.log(JSON.stringify({ ...info,relations:[...names],counts,migrations},null,2));
  await c.query('ROLLBACK');
 }finally{await c.end()}
}
main().catch(()=>{console.error('FRL inspection failed; check the private connection configuration.');process.exitCode=1});
