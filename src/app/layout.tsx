import type { Metadata } from "next";
import Link from "next/link";
import { Navigation } from "@/components/navigation";
import { BrandMark } from "@/components/brand-mark";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Lumora · 学习工作台", template: "%s · Lumora" },
  description: "Lumora 学习工作台：从理解一道题，到真正掌握一个知识点。",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-CN"><body>
    <a className="skip" href="#main">跳至正文</a>
    <header className="app-header">
      <Link className="brand" href="/" aria-label="Lumora 首页"><BrandMark /><span>Lumora</span></Link>
      <Navigation />
      <Link href="/login" className="account">登录 / 注册</Link>
    </header>
    <main id="main" className="workspace-main">{children}</main>
    <footer className="app-footer"><span>Lumora · 学习工作台</span><span>高一数学</span></footer>
  </body></html>;
}
