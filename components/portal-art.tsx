import StudioScene from './studio-scene';

export default function PortalArt({ village = false, os = false }: { village?: boolean; os?: boolean }) {
  const kind = village ? 'village' : os ? 'os' : 'portal';
  return <>
    <StudioScene kind={kind} />
    <svg className="premium-portal-art" viewBox="0 0 480 250" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={`portal-${kind}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={village ? '#c7eadf' : '#f4f8ff'}/><stop offset="1" stopColor={village ? '#63a99a' : '#8ca9d7'}/></linearGradient>
        <linearGradient id={`screen-${kind}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#1c2c43"/><stop offset="1" stopColor="#0b1422"/></linearGradient>
        <filter id={`shadow-${kind}`} x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="10"/></filter>
      </defs>
      <ellipse cx="240" cy="210" rx="165" ry="18" fill="#102544" opacity=".13" filter={`url(#shadow-${kind})`}/>
      {village ? <g>
        <path d="M48 155 235 52 434 151 242 226Z" fill={`url(#portal-${kind})`} stroke="#477d83" strokeWidth="2"/>
        <path d="M76 158Q145 101 211 150T376 145" stroke="#263a50" strokeWidth="21" strokeLinecap="round"/>
        <path d="M76 158Q145 101 211 150T376 145" stroke="#e7e6d9" strokeWidth="1.5" strokeDasharray="7 8"/>
        <path d="M227 69Q207 113 242 141T233 202" stroke="#4aaabd" strokeWidth="16" opacity=".85"/><path d="M220 123h42" stroke="#d3b984" strokeWidth="5"/>
        {[[139,117],[259,94],[337,133],[195,174]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}>
          <path d="M-24 2 0-19 25 2v28h-50Z" fill={i===2?'#eef5f8':'#dce6e1'} stroke="#668b89"/><path d="m-29 2 29-27L30 2 0 9Z" fill={i%2?'#2457e6':'#24364b'}/><path d="M-6 9h12v15H-6Z" fill="#f3cf83"/><path d="M-20 8h7v8h-7m26-8h7v8H6" fill="#b6d6cf"/>
        </g>)}
        {[[92,157],[114,131],[303,178],[380,111],[166,91],[281,79],[349,176]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}><path d="M0 5v16" stroke="#765a41" strokeWidth="4"/><path d="M0-22 15 5h-30Z" fill={i%2?'#19735f':'#246a5e'}/><path d="M0-11 11 8h-22Z" fill="#4c9a78"/></g>)}
        <g transform="translate(111 145) rotate(-24)"><rect width="26" height="12" rx="4" fill="#2457e6"/><path d="M7 2h10v5H7Z" fill="#d9f1f0"/><circle cx="6" cy="12" r="2.3" fill="#132033"/><circle cx="20" cy="12" r="2.3" fill="#132033"/></g>
      </g> : os ? <g>
        <path d="m88 173 151-69 157 69-157 67Z" fill={`url(#portal-${kind})`} stroke="#597ca8" strokeWidth="2"/>
        <path d="M151 42h177v111H151Z" rx="8" fill="#111c2c" stroke="#94acc9" strokeWidth="3"/><rect x="161" y="52" width="157" height="91" rx="3" fill={`url(#screen-${kind})`}/>
        <circle cx="166" cy="58" r="2" fill="#07976c"/><circle cx="174" cy="58" r="2" fill="#2457e6"/>
        <rect x="174" y="71" width="59" height="57" rx="4" fill="#eaf1fb"/><path d="M182 113 194 99 205 104 220 83" stroke="#2457e6" strokeWidth="3"/><rect x="239" y="71" width="68" height="24" rx="4" fill="#eaf1fb"/><path d="M248 79h39M248 86h28" stroke="#839ab8" strokeWidth="2"/><rect x="239" y="101" width="68" height="27" rx="4" fill="#eaf1fb"/><path d="M248 121v-9h8v9m5 0v-13h8v13m5 0v-17h8v17" stroke="#07976c" strokeWidth="3"/>
        <path d="M217 154h45l19 12h-83Z" fill="#879bb5"/><rect x="290" y="116" width="66" height="46" rx="5" fill="#f7f9fc" stroke="#8ea5c2"/><path d="M299 128h45M299 135h36M299 142h39" stroke="#9aabc0" strokeWidth="2"/><path d="m299 153 9-8 8 4 10-12 11 5" stroke="#2457e6" strokeWidth="2"/>
      </g> : <g>
        <path d="m67 177 173-76 177 74-176 66Z" fill={`url(#portal-${kind})`} stroke="#7186a6" strokeWidth="2"/>
        <path d="M132 46h174v111H132Z" fill="#111d2e" stroke="#9bb0cc" strokeWidth="4"/><rect x="141" y="55" width="156" height="92" rx="2" fill="#f4f7fb"/>
        <rect x="150" y="64" width="48" height="13" rx="2" fill="#e1eafa"/><rect x="202" y="64" width="41" height="13" rx="2" fill="#dcf1e9"/><rect x="247" y="64" width="41" height="13" rx="2" fill="#e1eafa"/>
        <path d="M153 126 175 109 194 115 214 94 233 101 278 78" stroke="#2457e6" strokeWidth="3"/><path d="M153 133h40m8 0h35m8 0h34" stroke="#9bacc1" strokeWidth="2"/><path d="M132 157h174l22 18H111Z" fill="#aabbd0" stroke="#748aa8"/><path d="M198 162h41l10 8h-61Z" fill="#7185a1"/>
        <g transform="translate(343 126) rotate(-7)"><rect width="54" height="39" rx="4" fill="#f8fbff" stroke="#9eb0c8"/><path d="M8 10h36M8 16h24" stroke="#8da0ba" strokeWidth="2"/><path d="M10 32v-7h7v7m5 0V21h7v11m5 0V18h7v14" stroke="#07976c" strokeWidth="3"/></g>
      </g>}
    </svg>
  </>;
}
