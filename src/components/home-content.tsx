import { Camera, NotebookPen, UserRound, ArrowRight } from "lucide-react";
import Link from "next/link";
import { HomeProfile } from "@/components/home-profile";
import { HomeActivity } from "@/components/home-activity";
import type { StudyProfile } from "@/lib/profile-schema";

export function HomeContent({ profile, local }: { profile?: StudyProfile; local: boolean }) {
  return <>
    <div className="page-heading home-heading"><div>
      <p className="eyebrow">学习工作台</p>
      <h1>每一次思考，都更进一步。</h1>
      <p>从一道题开始，找到你的数学节奏。</p>
    </div><div className="home-profile"><HomeProfile initial={profile} local={local} /></div></div>
    <section className="hero" aria-labelledby="today-title">
      <div className="hero-copy">
        <div className="hero-kicker">TODAY / 今日学习</div>
        <h2 id="today-title"><span style={{ display: "inline-block" }}>把不确定，</span><span style={{ display: "inline-block" }}>练成有把握。</span></h2>
        <p>选择一个知识点，开始今天的专项练习。</p>
        <div className="button-row">
          <Link className="button cream practice-start" href="/practice?topic=model">开始专项练习 <ArrowRight size={19} aria-hidden="true" /></Link>
          <Link className="button outline" href="/practice">选择知识点</Link>
        </div>
      </div>
      <svg className="prism-art" viewBox="0 0 520 280" fill="none" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
          <path d="m280 35-105 204h218L280 35Z" />
          <path d="M280 35v159l-105 45m105-45 113 45" strokeDasharray="4 4" opacity=".45" />
          <path d="M5 115h234l269 56M5 132h225l278 64M5 149h221l282 72" />
        </g>
        <text x="363" y="60" fill="currentColor" fontFamily="Georgia, serif" fontSize="23" fontStyle="italic">f(x)</text>
        <path d="m326 91 28-25h27" stroke="currentColor" opacity=".5" />
      </svg>
    </section>
    <div className="quick-grid">
      {[
        ["/learn", "拍照提问", "选图、圈选或输入题干", "去提问"],
        ["/analysis", "错题与复习", "回顾作答，理清每一步", "去复习"],
        ["/profile", "学习档案", "教材、选科与学习进度", "查看档案"],
      ].map(([href, title, sub, action], index) => {
        const Icon = [Camera, NotebookPen, UserRound][index];
        return <Link key={href} className="quick-card" href={href}>
          <span className="action-icon"><Icon size={27} strokeWidth={1.5} aria-hidden="true" /></span>
          <div><h3>{title}</h3><p>{sub}</p></div>
          <span className="card-action">{action} <ArrowRight size={17} aria-hidden="true" /></span>
        </Link>;
      })}
    </div>
    <HomeActivity local={local} />
    <p className="home-closing">专注当下的每一步。</p>
  </>;
}

