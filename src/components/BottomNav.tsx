import { Link } from "@tanstack/react-router";
import { BookOpen, Heart, Home, Search, Users } from "lucide-react";

const ITEMS = [
  { to: "/", label: "الرئيسية", icon: Home, exact: true },
  { to: "/fathers", label: "الآباء", icon: Users, exact: false },
  { to: "/search", label: "بحث", icon: Search, exact: false },
  { to: "/bible", label: "الكتاب", icon: BookOpen, exact: false },
  { to: "/favorites", label: "المفضلة", icon: Heart, exact: false },
] as const;

/** App-style tab bar, shown on phones only. */
export function BottomNav() {
  return (
    <nav
      aria-label="التنقل السريع"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/20 bg-background/85 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {ITEMS.map(({ to, label, icon: Icon, exact }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact, includeSearch: false }}
              className="group flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground transition-colors active:scale-95 data-[status=active]:text-gold"
            >
              <span className="flex h-7 w-12 items-center justify-center rounded-full transition-colors group-data-[status=active]:bg-gold/15">
                <Icon className="size-5" aria-hidden />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
