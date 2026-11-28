'use client';
import Link from 'next/link';
import {usePortfolioTheme} from './use-portfolio-theme';
import type {ReactNode} from 'react';
export default function PublicShell({eyebrow,title,description,children,desktop=false}:{eyebrow:string;title:string;description:string;children:ReactNode;desktop?:boolean}){const[night,toggle]=usePortfolioTheme();return <main className={'public-library release-shell'+(night?' folio-night':'')+(desktop?' release-desktop':'')}><header className="release-nav"><Link href="/" className="release-brand"><b>VB<span>✳</span></b><span>THE CURIOUS OPERATOR</span></Link><nav aria-label="Main navigation"><Link href="/work">Work</Link><Link href="/lab">Lab</Link><Link href="/os">OS</Link><Link href="/village">Village</Link><button onClick={toggle} aria-label={night?'Light theme':'Dark theme'}>{night?'☼':'☾'}</button></nav></header><section className="release-heading"><p>{eyebrow}</p><h1>{title}</h1><div>{description}</div></section>{children}</main>}
