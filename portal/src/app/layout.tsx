import type { Metadata } from "next";
import { project } from "@config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${project.name} · Developer Portal`,
  description: `Portal internal tim ${project.team}`,
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="gelap" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=JetBrains+Mono:wght@400;600&family=Montserrat:wght@400;500;600;700&display=swap"/>
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('portal.theme');if(t)document.documentElement.dataset.theme=t}catch(e){}" }}/>
      </head>
      <body>{children}</body>
    </html>
  );
}
