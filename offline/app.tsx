import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Link from "./link";
import { BrandMark } from "@/components/brand-mark";
import { StudySession } from "@/components/study-session";
import { Tutor } from "@/components/tutor";
import { HomeContent } from "@/components/home-content";
import { ProfileForm } from "@/components/profile-form";
import { NavigationLinks } from "@/components/navigation-links";
import { LocalMaterials } from "@/components/local-materials";
import { topics, type Topic } from "@/lib/practice";

const locationInApp = () =>
  new URL(location.hash.slice(1) || "/", "https://offline.invalid");

function App() {
  const [url, setUrl] = useState(locationInApp);
  useEffect(() => {
    const navigate = () => {
      setUrl(locationInApp());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  const path = url.pathname,
    query = url.searchParams,
    topic = query.get("topic") || "model";
  let content;
  if (path === "/practice")
    content = (
      <StudySession
        initialTopic={Object.hasOwn(topics, topic) ? (topic as Topic) : "model"}
      />
    );
  else if (path === "/analysis") content = <StudySession view="analysis" />;
  else if (path === "/materials") content = <LocalMaterials learnHref="#/learn" />;
  else if (path === "/learn")
    content = (
      <Tutor
        enabled={false}
        draftKey="question"
        currentUnit=""
        localNotebook
      />
    );
  else if (path === "/profile")
    content = (
      <>
        <h1>学习档案</h1>
        <ProfileForm canSave={false} />
      </>
    );
  else if (path === "/") content = <HomeContent local />;
  else content = <section className="panel empty"><h1>这个页面不存在</h1><p>可以返回工作台继续学习。</p><Link className="button" href="/">回到工作台</Link></section>;
  return (
    <>
      <a className="skip" href="#main">跳至正文</a>
      <div className="offline-shell"><header className="offline-bar">
        <Link className="brand" href="/" aria-label="Lumora 首页">
          <BrandMark /><strong>Lumora</strong>
        </Link>
        <span>离线版</span>
      </header>
      <NavigationLinks path={path} offline /></div>
      <main id="main" className="offline-main" key={url.href}>
        {content}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);



