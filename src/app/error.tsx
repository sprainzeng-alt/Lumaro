'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <div className="panel empty"><h2>暂时无法打开页面</h2><p>请检查网络和服务配置后重试。系统没有确认保存本次操作。</p><button className="button" onClick={reset}>重试</button></div>;}
