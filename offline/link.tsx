import type { AnchorHTMLAttributes } from "react";
export default function OfflineLink({
  href,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={href?.startsWith("/") ? "#" + href : href} {...props} />;
}
