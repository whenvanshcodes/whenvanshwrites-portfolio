'use client';

import {useRouter} from 'next/navigation';
import ProfessionalWork from './professional-work';

export default function ProfessionalHome(){
  const router=useRouter();
  const home=()=>{if(window.location.pathname==='/')window.scrollTo({top:0,behavior:'smooth'});else router.push('/');};
  return <ProfessionalWork active onExplore={()=>router.push('/village')} onChoose={home}/>;
}
