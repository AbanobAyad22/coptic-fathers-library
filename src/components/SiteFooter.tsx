import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { Facebook, MessageCircle } from "lucide-react";

import { CopticWord } from "@/components/CopticWord";
import { InstallApp } from "@/components/InstallApp";
import { fathersQuery } from "@/lib/queries";
import { FACEBOOK_URL, WHATSAPP_URL } from "@/lib/site";

const LINK =
  "inline-block rounded-full border border-border/60 px-3 py-1 text-xs hover:text-gold md:rounded-none md:border-0 md:px-0 md:py-1.5 md:text-sm";

export function SiteFooter() {
  const { data: fathers = [] } = useQuery(fathersQuery());

  return (
    <footer className="relative mt-4 border-t bg-card/60 pb-16 lg:pb-0">
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-gold to-transparent"
      />
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-x-4 gap-y-3 px-4 py-5 text-sm sm:gap-y-8 sm:py-10 md:grid-cols-3 md:gap-8">
        <div className="col-span-2 flex flex-col items-center gap-3 text-center md:col-span-1 md:block md:text-start">
          <p className="font-serif text-xl font-bold text-gold md:text-lg md:text-foreground">
            مكتبة الآباء
          </p>
          <CopticWord className="mt-2 hidden h-4 w-auto text-gold sm:block" />
          <p className="-mt-2 hidden text-sm font-semibold text-gold sm:block md:mt-1">
            أنا هو نور العالم
          </p>
          <p className="mt-1 hidden leading-relaxed text-muted-foreground sm:mt-2 sm:block">
            كتب وعظات وأقوال آباء الكنيسة القبطية، وكلمة الله، في مكان واحد منظم.
          </p>
          <div className="flex gap-3 md:mt-3 md:gap-2">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="تواصل عبر واتساب"
              className="inline-flex size-9 items-center justify-center rounded-full bg-[#25D366] text-white hover:opacity-90"
            >
              <MessageCircle className="size-5" aria-hidden />
            </a>
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="صفحتنا على فيسبوك"
              className="inline-flex size-9 items-center justify-center rounded-full bg-[#1877F2] text-white hover:opacity-90"
            >
              <Facebook className="size-5" aria-hidden />
            </a>
          </div>
          <InstallApp />
        </div>

        <nav aria-label="الآباء" className="hidden md:block">
          <h2 className="font-bold text-foreground">الآباء</h2>
          <ul className="mt-2 text-muted-foreground">
            {fathers.slice(0, 5).map((father) => (
              <li key={father.id}>
                <Link to="/fathers/$slug" params={{ slug: father.slug }} className={LINK}>
                  {father.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/fathers" className={`${LINK} font-semibold text-foreground`}>
                عرض الكل
              </Link>
            </li>
          </ul>
        </nav>

        <nav
          aria-label="روابط سريعة"
          className="col-span-2 border-t border-border/60 pt-3 md:col-span-1 md:border-0 md:pt-0"
        >
          <h2 className="hidden font-bold text-foreground md:block">روابط سريعة</h2>
          <ul className="flex flex-wrap justify-center gap-2 text-muted-foreground md:mt-2 md:block">
            <li className="hidden md:list-item">
              <Link to="/bible" className={LINK}>
                الكتاب المقدس
              </Link>
            </li>
            <li className="hidden md:list-item">
              <Link to="/songs" className={LINK}>
                الترانيم
              </Link>
            </li>
            <li className="hidden md:list-item">
              <Link to="/groups" className={LINK}>
                القراءة الجماعية
              </Link>
            </li>
            <li className="hidden md:list-item">
              <Link to="/quotes" className={LINK}>
                الأقوال
              </Link>
            </li>
            <li className="hidden md:list-item">
              <Link to="/topics" className={LINK}>
                المواضيع
              </Link>
            </li>
            <li className="hidden md:list-item">
              <Link to="/search" className={LINK}>
                البحث
              </Link>
            </li>
            <li>
              <Link to="/about" className={LINK}>
                عن الموقع وحقوق النشر
              </Link>
            </li>
            <li>
              <Link to="/contact" className={LINK}>
                تواصل معنا
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
