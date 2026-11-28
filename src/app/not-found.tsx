import Link from 'next/link';
export default function NotFound(){return <div className="panel empty"><h1>没有找到这个页面</h1><p>资料可能尚未录入，或链接已改变。</p><Link className="button" href="/">返回工作台</Link></div>;}
