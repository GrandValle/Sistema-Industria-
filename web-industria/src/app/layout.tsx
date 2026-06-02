import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Indústria | Gestão & Gráficos",
  description: "Sistema de monitoramento de produção e controle de galerias",

  openGraph: {
    title: "Indústria Web",
    description: "Painel de Controle de Produção Industrial",
    type: "website",
  },

  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Indústria Web",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
