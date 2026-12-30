import { BrandMark } from './brand-mark';

/** An editorial gateway between the two real sides of the portfolio. */
export function CreatorUniverse(){
 return <section className="creator-universe" aria-labelledby="creator-universe-title">
  <div className="creator-universe-copy">
   <div className="creator-universe-brands"><BrandMark kind="codes" compact/><span aria-hidden="true">↔</span><BrandMark kind="writes" compact/></div>
   <h3 id="creator-universe-title">Same mind.<br/><em>Different medium.</em></h3>
   <p>When I close the editor, I open a notebook. Poems, short stories and the places I see through a lens.</p>
   <div className="creator-universe-links">
    <a href="/writing" data-creator-target="writing">Read my writing <span aria-hidden="true">↗</span></a>
    <a href="/photography" data-creator-target="photography">Explore photographs <span aria-hidden="true">↗</span></a>
   </div>
  </div>
  <div className="creator-universe-art" aria-hidden="true">
   <div className="creator-universe-orbit"/>
   <div className="creator-universe-blueprint"><div className="creator-blueprint-grid"/><span>‹/›</span><i/><b/><small>const idea = begin();</small></div>
   <div className="creator-universe-sheet"><div className="creator-sheet-margin"/><div className="creator-sheet-word" lang="hi">लफ़्ज़<span>.</span></div><div className="creator-sheet-lines"><i/><i/><i/></div><small>whenvanshwrites.</small></div>
   <div className="creator-universe-frame"><i/><span/><b/></div>
   <span className="creator-universe-spark">✳</span>
  </div>
 </section>;
}
