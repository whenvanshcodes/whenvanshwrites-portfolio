import './brand-mark.css';

/** One visual family; distinct signatures for the code and literary work. */
export function BrandMark({kind='codes',compact=false}:{kind?:'codes'|'writes';compact?:boolean}){
 return <span className={'vb-brand vb-brand-'+kind+(compact?' vb-brand-compact':'')} aria-label={'WHENVANSH'+kind.toUpperCase()}>
   <span className="vb-symbol" aria-hidden="true">{kind==='writes'?'“':'‹/›'}</span>
   <span className="vb-wordmark" aria-hidden="true"><span className="vb-when">WHEN</span><span className="vb-vansh">VANSH<span>{kind.toUpperCase()}</span></span></span>
 </span>;
}
