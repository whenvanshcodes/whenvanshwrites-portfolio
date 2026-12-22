import {supabaseAdmin} from './portfolio-api';
export const site='https://whenvanshcodes.is-a.dev';
export type Writing={id:string;title:string;category:string;excerpt:string;body:string;created_at:number;updated_at:number};
export type Series={id:string;title:string;description:string;created_at:number};
export function slug(title:string,id:string){return (title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,80)||'entry')+'--'+id;}
export function entryId(value:string){return value.split('--').at(-1)||'';}
export async function writings():Promise<Writing[]>{const {data,error}=await supabaseAdmin().from('writings').select('id,title,category,excerpt,body,created_at,updated_at').eq('published',1).order('created_at',{ascending:false});if(error)throw Error('Unable to load published writing');return data||[];}
export async function series():Promise<Series[]>{const {data,error}=await supabaseAdmin().from('photo_series').select('id,title,description,created_at').order('created_at',{ascending:false});if(error)throw Error('Unable to load photography');return data||[];}
export function jsonLd(value:object){return JSON.stringify(value).replace(/</g,'\\u003c');}
