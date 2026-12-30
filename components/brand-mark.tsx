import './brand-mark.css';
import { WRITES_MONOGRAM_PATHS } from '../lib/writing-cards';

/** One visual family; distinct signatures for the code and literary work. */
export function BrandMark({kind='codes',compact=false}:{kind?:'codes'|'writes';compact?:boolean}){
 return <span className={'vb-brand vb-brand-'+kind+(compact?' vb-brand-compact':'')} aria-label={'WHENVANSH'+kind.toUpperCase()}>
   {kind==='writes'?<>
     <svg className="vb-writes-signature" width="48" height="48" viewBox="0 0 80 80" aria-hidden="true" focusable="false">{WRITES_MONOGRAM_PATHS.map((d,i)=><path key={i} d={d} fill="currentColor"/>)}</svg>
     <span className="vb-wordmark" aria-hidden="true"><span className="vb-when">when</span><span className="vb-vansh">vansh<span>writes</span><i>.</i></span></span>
   </>:<>
     <span className="vb-symbol" aria-hidden="true">‹/›</span>
     <span className="vb-wordmark" aria-hidden="true"><span className="vb-when">WHEN</span><span className="vb-vansh">VANSH<span>CODES</span></span></span>
   </>}
 </span>;
}
