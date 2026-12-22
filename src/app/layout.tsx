import type { Metadata, Viewport } from "next";
import { MenuDrawer } from "./ui/SideNav";
import { Preferences } from "./guest/Menu";
import { NavigationIntent } from "./ui/NavLink";
import Cenderawasih from "./ui/Cenderawasih";
import Motion from "./ui/Motion";
import AskBubble from "./ui/AskBubble";
import SiteFooter from "./ui/SiteFooter";
import Fonts from "./ui/Fonts";
import DualScript from "./ui/DualScript";
import { bootScript } from "./ui/boot";
import "../../public/aset/tema/theme.css";
import "../../public/aset/tema/themes.css";
import "../../public/aset/tema/prefs.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ANKARA · Angka Kesehatan Nusantara", template: "%s · ANKARA" },
  description: "Periksa angka lingkungan sebelum bertindak. Data resmi, berita yang diperiksa bersama manusia, dan aksi yang bisa dipertanggungjawabkan.",
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F4EF" },
    { media: "(prefers-color-scheme: dark)", color: "#0F141C" },
  ],
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: bootScript }}/></head>
      <body>
        <Cenderawasih/>
        {children}
        <SiteFooter/>
        <MenuDrawer controls={<Preferences/>}/>
        <NavigationIntent/>
        <Motion/>
        <Fonts/>
        <DualScript/>
        <AskBubble/>
      </body>
    </html>
  );
}
