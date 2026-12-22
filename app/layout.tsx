import type { Metadata } from "next";
import "./globals.css";
import PublicDirectory from "../components/public-directory";
import AskVB from "../components/ask-vb";

export const metadata: Metadata = {
  title: "Vansh Bhati — The Curious Operator",
  description: "Vansh Bhati is an analyst, builder and writer. Explore selected work, product thinking, writing and an optional interactive 3D world.",
  metadataBase: new URL('https://whenvanshcodes.is-a.dev'),
  verification: {google: process.env.GOOGLE_SITE_VERIFICATION},
  openGraph: {title:'Vansh Bhati — The Curious Operator',description:'Data analysis, business analysis and practical solutions for startups.',type:'website',images:[{url:'/portfolio-preview.png',width:1200,height:630,alt:'Vansh Bhati’s illustrated portfolio village'}]},
  twitter: {card:'summary_large_image',title:'Vansh Bhati — The Curious Operator',description:'Data analysis, business analysis and practical solutions for startups.',images:['/portfolio-preview.png']},
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="alternate icon" href="/favicon.svg" />
        <link rel="apple-touch-icon" href="/favicon.svg" />
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet"/>
        <link rel="stylesheet" href="/portfolio-theme.css"/>
        <link rel="stylesheet" href="/entry-editorial.css"/>
        <link rel="stylesheet" href="/premium-v2.css"/>
        <link rel="stylesheet" href="/release.css"/>
        <link rel="stylesheet" href="/signature.css"/>
        <link rel="stylesheet" href="/canopy-concept.css"/>
              <script
          type="text/javascript"
          dangerouslySetInnerHTML={{
            __html: `(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "z04m6nb40u");`,
          }}
        />
      </head>
      <body className="antialiased">{children}<PublicDirectory/><AskVB/></body>
    </html>
  );
}
