import pg from 'pg'; import {readFile} from 'node:fs/promises';
if(!process.env.DATABASE_URL) throw Error('DATABASE_URL required');
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL}); const c=await pool.connect();
try {await c.query('BEGIN'); for(const name of ['001_init.sql','002_research.sql','003_backlog.sql','004_guide_reviews.sql','005_lead_queue.sql','006_review_sharing.sql']) await c.query(await readFile(new URL('../db/'+name,import.meta.url),'utf8')); await c.query('COMMIT'); console.log('Schema ready');} catch(e){await c.query('ROLLBACK'); throw e;} finally{c.release();await pool.end();}
