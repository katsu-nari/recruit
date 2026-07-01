"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { ROUTE_LABELS } from "./nav-config";

// UUID等の動的セグメントはパンくずに出さず「詳細」と表示する
function isDynamicSegment(segment: string) {
  return /^[0-9a-f-]{20,}$/i.test(segment);
}

export function Breadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <nav className="flex items-center gap-1.5 text-xs text-slate-500" aria-label="breadcrumb">
      <Link href="/dashboard" className="flex items-center gap-1 hover:text-slate-700">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {segments.map((seg, i) => {
        const href = `/${segments.slice(0, i + 1).join("/")}`;
        const isLast = i === segments.length - 1;
        const label = isDynamicSegment(seg) ? "詳細" : (ROUTE_LABELS[seg] ?? seg);
        return (
          <span key={href} className="flex items-center gap-1.5">
            <ChevronRight className="h-3 w-3 text-slate-300" />
            {isLast ? (
              <span className="font-medium text-slate-700">{label}</span>
            ) : (
              <Link href={href} className="hover:text-slate-700">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
