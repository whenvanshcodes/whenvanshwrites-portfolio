import { emptyFeed, earthquakes, naturalEvents, orbit, weather, aircraft, web, cities, type Layer, type Feed, type Snapshot } from '../../../lib/observatory';
export const maxDuration=20;
export const revalidate=120;
const weatherUrl='https://api.open-meteo.com/v1/forecast?latitude='+cities.map(c=>c[1]).join(',')+'&longitude='+cities.map(c=>c[2]).join(',')+'&current=temperature_2m,wind_speed_10m&timezone=UTC';
async function read(layer:Layer,url:string,seconds:number,parse:(data:any)=>Partial<Feed>):Promise<Feed>{
  try{
    const res=await fetch(url,{next:{revalidate:seconds},signal:AbortSignal.timeout(9000),headers:{Accept:'application/json','User-Agent':'VanshBhatiInternetObservatory/1.0 (https://vansh-portfolio-latest-source.vercel.app/observatory)'}});
    if(!res.ok)throw Error('Source unavailable');
    const parsed=parse(await res.json());
    return {...emptyFeed(layer),...parsed,state:'available'};
  }catch{return emptyFeed(layer);}
}
export async function GET(){
  const day=new Date(Date.now()-2*86400000).toISOString().slice(0,10);
  const [earthquakesFeed,earth,iss,weatherFeed,air,pulse]=await Promise.all([
    read('earthquakes','https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',120,earthquakes),
    read('earth','https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=100',600,naturalEvents),
    read('orbit','https://api.wheretheiss.at/v1/satellites/25544',120,orbit),
    read('weather',weatherUrl,600,weather),
    read('air','https://opensky-network.org/api/states/all',1800,aircraft),
    read('web','https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/'+day.replace(/-/g,'/'),3600,d=>web(d,day)),
  ]);
  const data:Snapshot={generatedAt:new Date().toISOString(),feeds:{earthquakes:earthquakesFeed,earth,orbit:iss,weather:weatherFeed,air,web:pulse}};
  return Response.json(data,{headers:{'Cache-Control':'public, s-maxage=120, stale-while-revalidate=180','X-Content-Type-Options':'nosniff'}});
}
