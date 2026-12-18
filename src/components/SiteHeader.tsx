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
  return <img src="/logo-mark.svg" alt="" className="size-11 shrink-0 drop-shadow-sm" />;
}

export function SiteHeader() {
  const { user, staffRole } = useAuth();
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
    <header className="sticky top-0 z-40 border-b border-gold/20 bg-background/80 shadow-sm backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-6xl lg:h-16 items-center gap-2 px-3 sm:px-4">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full lg:hidden"
              aria-label="القائمة"
            >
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
              <div className="mt-3 flex items-center gap-2 border-t pt-4">
                <Button
                  variant="outline"
                  className="h-11 flex-1 gap-1"
                  onClick={() => prefs.changeScale(-1)}
                  disabled={!prefs.canShrink}
                  aria-label="تصغير الخط"
                >
                  <AArrowDown className="size-5" />
                </Button>
                <Button
                  variant="outline"
                  className="h-11 flex-1 gap-1"
                  onClick={() => prefs.changeScale(1)}
                  disabled={!prefs.canGrow}
                  aria-label="تكبير الخط"
                >
                  <AArrowUp className="size-5" />
                </Button>
                <Button
                  variant="outline"
                  className="h-11 flex-1"
                  onClick={prefs.toggleDark}
                  aria-label={prefs.dark ? "الوضع النهاري" : "الوضع الليلي"}
                >
                  {prefs.dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
                </Button>
              </div>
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
          className="flex min-w-0 items-center gap-2 font-bold text-foreground"
        >
          <Logo />
          <span className="truncate font-serif text-xl tracking-tight">مكتبة الآباء</span>
        </Link>

        <nav
          aria-label="القائمة الرئيسية"
          className="mx-auto hidden items-center gap-0.5 rounded-full border bg-muted/50 p-1 lg:flex"
        >
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-background hover:text-foreground data-[status=active]:bg-gold data-[status=active]:text-gold-foreground data-[status=active]:shadow-sm"
              activeOptions={{ exact: item.exact, includeSearch: false }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mr-auto flex shrink-0 items-center">
          <Button variant="ghost" size="icon" asChild className="rounded-full">
            <Link to="/search" aria-label="بحث">
              <Search className="size-5" />
            </Link>
          </Button>
          <DropdownMenu dir="rtl">
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="hidden rounded-full lg:inline-flex"
                aria-label="حجم الخط"
              >
                <AArrowUp className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem
                disabled={!prefs.canGrow}
                onSelect={(e) => {
                  e.preventDefault();
                  prefs.changeScale(1);
                }}
              >
                <AArrowUp className="size-4" />
                تكبير الخط
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!prefs.canShrink}
                onSelect={(e) => {
                  e.preventDefault();
                  prefs.changeScale(-1);
                }}
              >
                <AArrowDown className="size-4" />
                تصغير الخط
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="icon"
            onClick={prefs.toggleDark}
            className="hidden rounded-full lg:inline-flex"
            aria-label={prefs.dark ? "الوضع النهاري" : "الوضع الليلي"}
          >
            {prefs.dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>

          {user ? (
            <DropdownMenu dir="rtl">
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="حسابي"
                  className="relative rounded-full"
                >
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
                {staffRole && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">لوحة التحكم</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}>تسجيل الخروج</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              size="sm"
              asChild
              className="mr-1 rounded-full bg-gold px-4 text-gold-foreground hover:bg-gold/90"
            >
              <Link to="/auth">دخول</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
