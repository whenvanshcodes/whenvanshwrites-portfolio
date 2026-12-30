import type { Metadata } from 'next';
import { absolute } from '../../lib/archive-seo';
import Observatory from '../../components/observatory';
const desc='A public data experiment by Vansh Bhati: observe Earth’s earthquakes, natural events, the International Space Station, weather, airspace and Wikipedia traffic in one interactive dashboard.';
export const metadata:Metadata={title:'The Internet Observatory | Vansh Bhati',description:desc,alternates:{canonical:absolute('/observatory')},openGraph:{title:'The Internet Observatory',description:desc,url:absolute('/observatory'),type:'website'},robots:{index:true,follow:true}};
export default function ObservatoryPage(){return <Observatory/>;}
