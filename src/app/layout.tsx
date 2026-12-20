import type { Metadata, Viewport } from "next";
import Motion from "./ui/Motion";
import AskBubble from "./ui/AskBubble";
import "../../public/aset/tema/theme.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ANKARA · Angka Kesehatan Nusantara", template: "%s · ANKARA" },
  description: "Periksa angka lingkungan sebelum bertindak. Data resmi, berita yang diperiksa bersama manusia, dan aksi yang bisa dipertanggungjawabkan.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F4EF" },
    { media: "(prefers-color-scheme: dark)", color: "#0F141C" },
  ],
};

const boot = "document.documentElement.classList.add('ankara-js');var d=document.documentElement;d.dataset.mode='sistem';try{var l=localStorage.getItem('ankara.locale');if(l==='en')d.lang='en';var g=JSON.parse(sessionStorage.getItem('ankara.guest.v1')||'{}');if(g.theme==='terang'||g.theme==='gelap')d.dataset.mode=g.theme}catch(e){}";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: boot }}/></head>
      <body>
        {children}
        <Motion/>
        <AskBubble/>
      </body>
    </html>
  );
}
