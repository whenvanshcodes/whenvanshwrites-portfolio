import {DatabaseSync} from 'node:sqlite';
import {queries,sessionRows} from '../../../lib/portfolio-lab';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
type EventRow={type?:string;created_at?:string;repo?:{name?:string};payload?:{commits?:{message?:string;sha?:string}[]}};
type RepoRow={name:string;html_url:string;language?:string|null;pushed_at?:string;description?:string|null};
async function github(path:string){const r=await fetch('https://api.github.com/users/whenvanshcodes/'+path,{headers:{Accept:'application/vnd.github+json','User-Agent':'Vansh-portfolio-lab'},next:{revalidate:1800},signal:AbortSignal.timeout(7000)});if(!r.ok)throw new Error('GitHub public API returned '+r.status);return r.json();}
export async function GET(request:Request){
 const url=new URL(request.url),mode=url.searchParams.get('mode')||'sql';
 if(mode==='github'){
  try{const [events,repos]=await Promise.all([github('events/public?per_page=100'),github('repos?sort=pushed&per_page=100&type=owner')]) as [EventRow[],RepoRow[]];
   const days:Record<string,number>={},languages:Record<string,number>={};events.forEach(e=>{if(e.created_at){const d=e.created_at.slice(0,10);days[d]=(days[d]||0)+1;}});
   repos.forEach(r=>{if(r.language)languages[r.language]=(languages[r.language]||0)+1;});
   return Response.json({days,languages,repos:repos.slice(0,8).map(r=>({name:r.name,url:r.html_url,language:r.language,updated:r.pushed_at,description:r.description})),events:events.slice(0,12).map(e=>({type:e.type,repo:e.repo?.name,date:e.created_at,commits:e.payload?.commits?.slice(0,3)})),note:'Public GitHub events only; not the full contribution calendar. Languages count public repositories by primary language.'},{headers:{'Cache-Control':'public, s-maxage=1800, stale-while-revalidate=3600'}});
  }catch{return response({error:'Public GitHub data is temporarily unavailable. Open the profile for current activity.'},503);}
 }
 if(mode==='health')return response({status:'ok',service:'Portfolio Lab',dataset:'synthetic sample sessions',records:sessionRows.length,readOnly:true});
 if(mode!=='sql')return response({error:'Unknown mode'},400);
 const q=queries.find(q=>q.id===(url.searchParams.get('query')||'channels'));if(!q)return response({error:'Unknown query. Select one of the published read-only queries.'},400);
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('CREATE TABLE sessions (id INTEGER PRIMARY KEY, channel TEXT, product TEXT, activated INTEGER, checkout INTEGER, purchased INTEGER, amount INTEGER, is_returning INTEGER)');
  const insert=db.prepare('INSERT INTO sessions VALUES (?, ?, ?, ?, ?, ?, ?, ?)');db.exec('BEGIN');for(const r of sessionRows)insert.run(r.id,r.channel,r.product,r.activated,r.checkout,r.purchased,r.amount,r.returning);db.exec('COMMIT');
  const rows=db.prepare(q.sql).all();return response({query:q.sql,rows,recordCount:sessionRows.length,note:'Synthetic demonstration data. No customer information or production database access.'});
 }finally{db.close();}
}
