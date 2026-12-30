import PortfolioEntry from '../components/portfolio-entry';
import type {Metadata} from 'next';
import projects from '../data/project-defaults.json';
export const dynamic='force-dynamic';
type SearchParams=Promise<{play?:string|string[];game?:string|string[];view?:string|string[];work?:string|string[];project?:string|string[]}>;
export async function generateMetadata({searchParams}:{searchParams:SearchParams}):Promise<Metadata>{
  const params=await searchParams;
  if(params.game!=='1'&&params.play!=='1'){
    const id=typeof params.project==='string'?params.project:'';
    const project=projects.find(p=>p.id===id);
    if(!project)return {};
    const title=project.title+' | Vansh Bhati',description=project.summary;
    const url='/?view=professional&project='+encodeURIComponent(id);
    const image=id==='gali'?{url:'/gali-assets/launch-cover.webp',width:1672,height:941,alt:'Illustrated GALI cover'}:{url:'/project-art/'+id+'.webp',width:553,height:466,alt:project.title+' — conceptual project artwork'};
    return {title,description,alternates:{canonical:url},openGraph:{title,description,url,type:'website',images:[image]},twitter:{card:'summary_large_image',title,description,images:[image.url]}};
  }
  const title='GALI — A playable love letter to Indore | Vansh Bhati';
  const description='Race through a stylised Indore, explore Rajwada and Sarafa Bazaar, meet local characters and keep the city clean. An original free browser game by Vansh Bhati.';
  const image={url:'/gali-assets/launch-cover.webp',width:1672,height:941,alt:'Illustrated GALI cover: an orange car and the old streets of Indore at sunset'};
  return {title,description,alternates:{canonical:'/?game=1'},openGraph:{title,description,url:'/?game=1',type:'website',images:[image]},twitter:{card:'summary_large_image',title,description,images:[image.url]}};
}
export default async function PortfolioPage({searchParams}:{searchParams:SearchParams}){
  const params=await searchParams;
  return <><PortfolioEntry initialGame={params.play==='1'} initialLanding={params.game==='1'} initialWork={params.view==='professional'||params.work==='1'}/><noscript><section style={{padding:32,background:"#f5f1e8",color:"#25332e"}}><h1>Vansh Bhati</h1><p>Data analyst. Business analyst. Problem solver for startups.</p><p>Enable JavaScript to choose the work portfolio or the interactive city.</p><a href="/resume">Read my resume</a> · <a href="mailto:vanshbhati522@gmail.com">Email me</a></section></noscript></>;
}
