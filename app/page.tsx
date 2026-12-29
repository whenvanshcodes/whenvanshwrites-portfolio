import PortfolioEntry from '../components/portfolio-entry';
export const dynamic='force-dynamic';
export default async function PortfolioPage({searchParams}:{searchParams:Promise<{play?:string|string[];game?:string|string[];view?:string|string[];work?:string|string[]}>}){
  const params=await searchParams;
  return <><PortfolioEntry initialGame={params.play==='1'} initialLanding={params.game==='1'} initialWork={params.view==='professional'||params.work==='1'}/><noscript><section style={{padding:32,background:"#f5f1e8",color:"#25332e"}}><h1>Vansh Bhati</h1><p>Data analyst. Business analyst. Problem solver for startups.</p><p>Enable JavaScript to choose the work portfolio or the interactive city.</p><a href="/resume">Read my resume</a> · <a href="mailto:vanshbhati522@gmail.com">Email me</a></section></noscript></>;
}
