import type { ReactNode } from 'react';
import './archive.css';

export function ArchiveShell({children,active}:{children:ReactNode;active:'writing'|'photography'}) {
  return <main className="archive-shell">
    <header className="archive-header"><a className="archive-brand" href="/">when<span>vansh</span>writes<span>.</span></a>
      <nav aria-label="Creative archive"><a href="/writing" aria-current={active==='writing'?'page':undefined}>Writing</a><a href="/photography" aria-current={active==='photography'?'page':undefined}>Photography</a><a href="/?view=professional">Portfolio ↗</a></nav>
    </header>
    {children}
    <footer className="archive-footer"><span>Written and photographed by Vansh Bhati.</span><a href="https://www.instagram.com/whenvanshwrites" target="_blank" rel="noreferrer">Instagram ↗</a><a href="/">Home ↗</a></footer>
  </main>;
}
