'use client';
import {useCallback,useEffect,useState} from 'react';
export function usePortfolioTheme(){const[night,setNight]=useState(false);useEffect(()=>{const sync=()=>{let value=matchMedia('(prefers-color-scheme: dark)').matches;try{const saved=localStorage.getItem('vansh-lab-night');if(saved!==null)value=saved==='true';}catch{}setNight(value);};sync();window.addEventListener('lab:theme',sync);window.addEventListener('storage',sync);return()=>{window.removeEventListener('lab:theme',sync);window.removeEventListener('storage',sync);};},[]);const toggle=useCallback(()=>{setNight(current=>{const value=!current;try{localStorage.setItem('vansh-lab-night',String(value));}catch{}queueMicrotask(()=>window.dispatchEvent(new Event('lab:theme')));return value;});},[]);return[night,toggle] as const;}


/* The portfolio's paper-first visual theme is independent of the game's day/night preference. */
export function usePlaygroundTheme(){
 const [night,setNight]=useState(false);
 useEffect(()=>{const sync=()=>{try{setNight(localStorage.getItem('vansh-playground-theme')==='dark');}catch{}};sync();window.addEventListener('portfolio:playground-theme',sync);window.addEventListener('storage',sync);return()=>{window.removeEventListener('portfolio:playground-theme',sync);window.removeEventListener('storage',sync);};},[]);
 const toggle=useCallback(()=>setNight(value=>{const next=!value;try{localStorage.setItem('vansh-playground-theme',next?'dark':'light');}catch{}queueMicrotask(()=>window.dispatchEvent(new Event('portfolio:playground-theme')));return next;}),[]);
 return [night,toggle] as const;
}
