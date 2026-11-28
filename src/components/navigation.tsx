"use client";
import { usePathname } from "next/navigation";
import { NavigationLinks } from "./navigation-links";
export function Navigation() {
  const path = usePathname();
  return <NavigationLinks path={path} />;
}

