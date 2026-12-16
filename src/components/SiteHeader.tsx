import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { AArrowDown, AArrowUp, Menu, Moon, Search, Sun, User } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { useGroupUnread } from "@/hooks/use-group-unread";
import { useReadingPrefs } from "@/hooks/use-reading-prefs";
import { supabase } from "@/integrations/supabase/client";

const NAV = [
  { to: "/", label: "الرئيسية", exact: true },
  { to: "/fathers", label: "الآباء", exact: false },
  { to: "/topics", label: "المواضيع", exact: false },
  { to: "/quotes", label: "الأقوال", exact: false },
  { to: "/bible", label: "الكتاب المقدس", exact: false },
  { to: "/songs", label: "الترانيم", exact: false },
  { to: "/search", label: "البحث", exact: false },
  { to: "/favorites", label: "المفضلة", exact: false },
] as const;

function Logo() {
  return <img src="/logo-mark.svg" alt="" className="size-14 shrink-0" />;
}

export function SiteHeader() {
  const { user, isAdmin } = useAuth();
  const unread = useGroupUnread();
  const prefs = useReadingPrefs();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-1 px-3">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="القائمة">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader>
              <SheetTitle>مكتبة الآباء</SheetTitle>
            </SheetHeader>
            <nav aria-label="القائمة الرئيسية" className="flex flex-col gap-1 px-3">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-12 items-center rounded-md border-r-4 border-transparent px-4 text-base font-semibold hover:bg-accent data-[status=active]:border-gold data-[status=active]:bg-accent"
                  activeOptions={{ exact: item.exact, includeSearch: false }}
                >
                  {item.label}
                </Link>
              ))}
              {!user && (
                <Link
                  to="/auth"
                  onClick={() => setMenuOpen(false)}
                  className="mt-2 flex min-h-12 items-center justify-center rounded-md bg-primary px-4 text-base font-semibold text-primary-foreground"
                >
                  دخول
                </Link>
              )}
            </nav>
          </SheetContent>
        </Sheet>

        <Link
          to="/"
          aria-label="مكتبة الآباء — أنا هو نور العالم"
          className="flex min-w-0 items-center gap-2.5 font-bold text-foreground"
        >
          <Logo />
          <span className="truncate text-xl">مكتبة الآباء</span>
        </Link>

        <nav aria-label="القائمة الرئيسية" className="mr-6 hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="whitespace-nowrap border-b-2 border-transparent px-3 py-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground data-[status=active]:border-gold data-[status=active]:text-foreground"
              activeOptions={{ exact: item.exact, includeSearch: false }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mr-auto flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => prefs.changeScale(-1)}
            disabled={!prefs.canShrink}
            aria-label="تصغير الخط"
          >
            <AArrowDown className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => prefs.changeScale(1)}
            disabled={!prefs.canGrow}
            aria-label="تكبير الخط"
          >
            <AArrowUp className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={prefs.toggleDark}
            aria-label={prefs.dark ? "الوضع النهاري" : "الوضع الليلي"}
          >
            {prefs.dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>

          {user ? (
            <DropdownMenu dir="rtl">
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="حسابي" className="relative">
                  <User className="size-5" />
                  {unread.total > 0 && (
                    <span className="absolute end-1.5 top-1.5 size-2.5 rounded-full bg-[#25D366] ring-2 ring-background" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="truncate text-xs font-normal text-muted-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/favorites">المفضلة</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/collections">مجموعاتي</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/notes">ملاحظاتي</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/groups" className="flex w-full items-center justify-between">
                    القراءة الجماعية
                    {unread.total > 0 && (
                      <span className="rounded-full bg-[#25D366] px-1.5 text-xs font-bold text-white">
                        {unread.total}
                      </span>
                    )}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/profile">الملف الشخصي</Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">لوحة التحكم</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}>تسجيل الخروج</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="ghost" size="sm" asChild className="px-2">
              <Link to="/auth">دخول</Link>
            </Button>
          )}
          <Button variant="ghost" size="icon" asChild className="lg:hidden">
            <Link to="/search" aria-label="بحث">
              <Search className="size-5" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
