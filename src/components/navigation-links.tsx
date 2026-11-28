"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LayoutDashboard, BookOpen, Camera, ChartNoAxesCombined, FolderOpen, UserRound, Settings2, Ellipsis, X } from "lucide-react";

const primary = [["/", "工作台", LayoutDashboard], ["/learn", "提问", Camera], ["/practice", "练习", BookOpen], ["/analysis", "错题与复习", ChartNoAxesCombined]] as const;
const secondary = [["/materials", "资料库", FolderOpen], ["/profile", "学习档案", UserRound], ["/setup", "连接设置", Settings2]] as const;
export function NavigationLinks({ path, offline = false }: { path: string; offline?: boolean }) {
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [path]);
  useEffect(() => {
    if (!more) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setMore(false); };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [more]);
  const extra = secondary.filter(([href]) => !offline || href !== "/setup");
  const active = (href: string) => href === "/" ? path === "/" : path.startsWith(href);
  return <>
    <nav className="desktop-navigation" aria-label="主导航">
      {[...primary, ...extra].map(([href, label, Icon]) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}><Icon size={17} aria-hidden="true" /><span>{label}</span></Link>)}
    </nav>
    <nav className="mobile-navigation" aria-label="手机主导航">
      {primary.map(([href, label, Icon]) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}><Icon size={20} aria-hidden="true" /><span>{label}</span></Link>)}
      <button type="button" aria-expanded={more} aria-controls="mobile-more" onClick={() => setMore(!more)}><Ellipsis size={20} aria-hidden="true" /><span>更多</span></button>
    </nav>
    {more && <div className="mobile-more" id="mobile-more"><div className="section-heading"><h2>我的学习空间</h2><button className="close-more" type="button" aria-label="关闭更多菜单" onClick={() => setMore(false)}><X size={20} /></button></div>
      {extra.map(([href, label, Icon]) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} onClick={() => setMore(false)}><Icon size={20} aria-hidden="true" />{label}</Link>)}
    </div>}
  </>;
}
