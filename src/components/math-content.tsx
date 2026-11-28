"use client";

import { useEffect, useRef } from "react";
import renderMathInElement from "katex/contrib/auto-render";
import "katex/dist/katex.min.css";
import "./math-content.css";

/** Treat model and student content as text; only KaTeX may create markup. */
export function MathContent({ text, className = "" }: { text: string; className?: string }) {
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!content.current) return;
    content.current.textContent = text;
    renderMathInElement(content.current, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false },
        { left: "$", right: "$", display: false },
      ],
      trust: false,
      strict: "warn",
      throwOnError: false,
      maxSize: 20,
      maxExpand: 1000,
      macros: {},
      errorColor: "#c87171",
    });
  }, [text]);
  // React owns the outer node; the effect owns its descendants after hydration.
  return <div className={`math-content ${className}`}><div ref={content} /></div>;
}
