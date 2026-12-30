import type { ReactNode } from 'react';
import { BrandMark } from './brand-mark';
import { siteOrigin } from '../lib/archive-seo';
import './archive.css';

export function ArchiveShell({children,active}:{children:ReactNode;active:'writing'|'photography'}) {
 const domain=new URL(siteOrigin()).host;
 return <main className={'archive-shell archive-'+active}>
  <header className="archive-header"><div className="archive-brand-stack"><a href="/writing" aria-label="WHENVANSHWRITES — writing archive"><BrandMark kind="writes"/></a><a href={siteOrigin()} className="archive-site-address">{domain}</a></div>
   <nav aria-label="Creative archive"><a href="/writing" aria-current={active==='writing'?'page':undefined}>Writing</a><a href="/photography" aria-current={active==='photography'?'page':undefined}>Photography</a><a className="archive-code-link" href="/?view=professional" data-creator-target="codes" aria-label="Back to WHENVANSHCODES"><BrandMark kind="codes" compact/><span className="archive-nav-arrow" aria-hidden="true">↗</span></a></nav>
  </header>
  {children}
  <footer className="archive-footer"><div className="archive-footer-left"><a href="/writing"><BrandMark kind="writes"/></a><p>Words and photographs by Vansh Bhati.</p><a href={siteOrigin()} className="archive-site-address">{domain}</a></div><div className="archive-footer-links"><a href="/writing">Writing ↗</a><a href="/photography">Photography ↗</a><a href="https://www.instagram.com/whenvanshwrites" target="_blank" rel="noreferrer">Instagram ↗</a><a href="/?view=professional" data-creator-target="codes">WHENVANSHCODES ↗</a></div></footer>
 </main>;
}
