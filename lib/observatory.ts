export type Layer = 'earthquakes' | 'earth' | 'orbit' | 'weather' | 'air' | 'web';
export type Point = { id:string; label:string; lat:number; lon:number; detail:string; at?:string; size?:number };
export type Feed = { state:'available'|'unavailable'; source:string; url:string; count:number|null; unit:string; asOf?:string; points:Point[]; items:{label:string;value:number;detail?:string;url?:string}[]; note:string };
export type Snapshot = { generatedAt:string; feeds:Record<Layer,Feed> };
export const layers:Layer[]=['earthquakes','earth','orbit','weather','air','web'];
export const feedInfo:Record<Layer,{title:string;source:string;url:string;color:string;unit:string;note:string}>={
  earthquakes:{title:'Seismic activity',source:'USGS',url:'https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php',color:'#f5a05e',unit:'events · 24h',note:'Recorded earthquakes in the past 24 hours, not predictions.'},
  earth:{title:'Natural events',source:'NASA EONET',url:'https://eonet.gsfc.nasa.gov/',color:'#ff7489',unit:'open events mapped',note:'Recent mapped open events; curated coverage is incomplete.'},
  orbit:{title:'In orbit',source:'Where the ISS at?',url:'https://wheretheiss.at/',color:'#a5b5ff',unit:'km altitude · ISS',note:'Latest ISS position from a public orbital data service; not all satellites.'},
  weather:{title:'Weather watch',source:'Open-Meteo',url:'https://open-meteo.com/',color:'#67e4bf',unit:'cities reporting',note:'Current modeled weather for selected cities; wind in km/h.'},
  air:{title:'Airspace',source:'OpenSky Network',url:'https://openskynetwork.github.io/opensky-api/',color:'#75c4ff',unit:'airborne aircraft seen',note:'Coarse 10° grid, partial public receiver coverage. Cached 30 minutes; not for navigation.'},
  web:{title:'Web pulse',source:'Wikimedia Analytics',url:'https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/',color:'#e8d57a',unit:'views · top article',note:'Most viewed English Wikipedia articles from two UTC days ago, not all internet traffic.'},
};
export const emptyFeed=(layer:Layer):Feed=>({state:'unavailable',source:feedInfo[layer].source,url:feedInfo[layer].url,count:null,unit:feedInfo[layer].unit,points:[],items:[],note:feedInfo[layer].note});
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
export const coords=(lon:unknown,lat:unknown):[number,number]|null=>finite(lon)&&finite(lat)&&Math.abs(lon)<=180&&Math.abs(lat)<=90?[lon,lat]:null;
const str=(s:unknown,fallback='')=>typeof s==='string'?s:fallback;
const time=(ms:unknown)=>finite(ms)&&Number.isFinite(new Date(ms).getTime())?new Date(ms).toISOString():undefined;
export function earthquakes(data:any):Partial<Feed>{
  if(!Array.isArray(data?.features))throw Error('Invalid earthquake feed');
  const points:Point[]=data.features.flatMap((f:any)=>{
    const c=coords(f.geometry?.coordinates?.[0],f.geometry?.coordinates?.[1]);if(!c)return [];
    const p=f.properties||{},mag=finite(p.mag)?p.mag:null;
    return [{id:str(f.id),label:str(p.place,'Recorded earthquake'),lat:c[1],lon:c[0],detail:mag===null?'Magnitude unavailable':'M '+mag.toFixed(1),size:mag===null?3:Math.max(2,Math.min(9,mag+2)),at:time(p.time)}];
  }).sort((a:Point,b:Point)=>(b.at||'').localeCompare(a.at||''));
  return {count:points.length,points:points.slice(0,350),asOf:time(data.metadata?.generated)};
}
export function naturalEvents(data:any):Partial<Feed>{
  if(!Array.isArray(data?.events))throw Error('Invalid EONET feed');
  const points:Point[]=data.events.flatMap((e:any)=>{
    // Only use provider-supplied point locations, not invented polygon centroids.
    const g=Array.isArray(e.geometry)?[...e.geometry].reverse().find((g:any)=>g.type==='Point'&&coords(g.coordinates?.[0],g.coordinates?.[1])):null;
    if(!g)return [];const c=coords(g.coordinates[0],g.coordinates[1])!;
    return [{id:str(e.id),label:str(e.title,'Natural event'),lat:c[1],lon:c[0],detail:str(e.categories?.[0]?.title,'Natural event'),at:str(g.date)||undefined}];
  });
  return {count:points.length,points,note:feedInfo.earth.note+' Polygon-only events are excluded.'};
}
export function orbit(data:any):Partial<Feed>{
  const c=coords(data?.longitude,data?.latitude);if(!c||!finite(data?.altitude))throw Error('Invalid orbit feed');
  const at=time(finite(data.timestamp)?data.timestamp*1000:null);
  return {count:Math.round(data.altitude),asOf:at,points:[{id:'iss',label:'International Space Station',lat:c[1],lon:c[0],detail:Math.round(data.altitude)+' km altitude',at,size:8}],items:finite(data.velocity)?[{label:'Orbital speed',value:Math.round(data.velocity),detail:'km/h'}]:[]};
}
export const cities=[['Indore',22.72,75.86],['Ahmedabad',23.02,72.57],['Mumbai',19.08,72.88],['London',51.51,-.13],['New York',40.71,-74.01],['Tokyo',35.68,139.69],['Sydney',-33.87,151.21],['Cape Town',-33.92,18.42],['São Paulo',-23.55,-46.63],['Singapore',1.35,103.82]] as const;
export function weather(data:any):Partial<Feed>{
  if(!Array.isArray(data)||data.length!==cities.length)throw Error('Invalid weather feed');
  const points:Point[]=data.flatMap((d:any,i:number)=>{
    const city=cities[i],c=d?.current;if(!finite(c?.temperature_2m))return [];
    const wind=finite(c.wind_speed_10m)?' · Wind '+Math.round(c.wind_speed_10m)+' km/h':'';
    return [{id:city[0],label:city[0],lat:city[1],lon:city[2],detail:Math.round(c.temperature_2m)+'°C'+wind,at:typeof c.time==='string'?c.time+'Z':undefined}];
  });
  if(!points.length)throw Error('Empty weather feed');
  return {count:points.length,points,asOf:points[0].at};
}
export function aircraft(data:any):Partial<Feed>{
  if(!Array.isArray(data?.states))throw Error('Invalid aircraft feed');
  const cells=new Map<string,{lat:number;lon:number;n:number}>();
  let count=0;
  for(const s of data.states){if(!Array.isArray(s)||s[8]!==false)continue;const c=coords(s[5],s[6]);if(!c)continue;
    const lon=Math.min(175,Math.floor(c[0]/10)*10+5),lat=Math.min(85,Math.floor(c[1]/10)*10+5),id=lon+':'+lat;
    const cell=cells.get(id)||{lon,lat,n:0};cell.n++;cells.set(id,cell);count++;
  }
  return {count,asOf:time(finite(data.time)?data.time*1000:null),points:Array.from(cells,([id,c])=>({id,label:'Airspace grid cell',lat:c.lat,lon:c.lon,detail:c.n+' airborne aircraft seen',size:Math.min(12,2+Math.log2(c.n+1))}))};
}
export function web(data:any,date:string):Partial<Feed>{
  if(!Array.isArray(data?.items?.[0]?.articles))throw Error('Invalid web feed');
  const articles=data.items[0].articles.filter((a:any)=>typeof a.article==='string'&&finite(a.views)&&!['Main_Page','Special:Search'].includes(a.article)&&!a.article.startsWith('Special:')).slice(0,8);
  return {count:articles[0]?.views??0,asOf:date+'T00:00:00.000Z',items:articles.map((a:any)=>({label:a.article.replace(/_/g,' '),value:a.views,url:'https://en.wikipedia.org/wiki/'+encodeURIComponent(a.article)}))};
}
