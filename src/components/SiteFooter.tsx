import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { Facebook, MessageCircle } from "lucide-react";

import { CopticWord } from "@/components/CopticWord";
import { fathersQuery } from "@/lib/queries";
import { FACEBOOK_URL, WHATSAPP_URL } from "@/lib/site";

const LINK = "inline-block py-1.5 hover:text-gold";

export function SiteFooter() {
  const { data: fathers = [] } = useQuery(fathersQuery());

  return (
    <footer className="mt-2 border-t pb-20 lg:pb-0 bg-card/60">
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-x-4 gap-y-8 px-4 py-10 text-sm md:grid-cols-3 md:gap-8">
        <div className="col-span-2 md:col-span-1">
          <p className="text-lg font-bold text-foreground">مكتبة الآباء</p>
          <CopticWord className="mt-2 h-4 w-auto text-gold" />
          <p className="mt-1 text-sm font-semibold text-gold">أنا هو نور العالم</p>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            كتب وعظات وأقوال آباء الكنيسة القبطية، وكلمة الله، في مكان واحد منظم.
          </p>
          <div className="mt-3 flex gap-2">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="تواصل عبر واتساب"
              className="inline-flex size-10 items-center justify-center rounded-full bg-[#25D366] text-white hover:opacity-90"
            >
              <MessageCircle className="size-5" aria-hidden />
            </a>
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="صفحتنا على فيسبوك"
              className="inline-flex size-10 items-center justify-center rounded-full bg-[#1877F2] text-white hover:opacity-90"
            >
              <Facebook className="size-5" aria-hidden />
            </a>
          </div>
        </div>

        <nav aria-label="الآباء">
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

        <nav aria-label="روابط سريعة">
          <h2 className="font-bold text-foreground">روابط سريعة</h2>
          <ul className="mt-2 text-muted-foreground">
            <li>
              <Link to="/bible" className={LINK}>
                الكتاب المقدس
              </Link>
            </li>
            <li>
              <Link to="/songs" className={LINK}>
                الترانيم
              </Link>
            </li>
            <li>
              <Link to="/groups" className={LINK}>
                القراءة الجماعية
              </Link>
            </li>
            <li>
              <Link to="/quotes" className={LINK}>
                الأقوال
              </Link>
            </li>
            <li>
              <Link to="/topics" className={LINK}>
                المواضيع
              </Link>
            </li>
            <li>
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
      <p className="border-t px-4 py-4 text-center text-sm text-muted-foreground">
        كل المحتوى منسوب لأصحابه مع ذكر المصدر
      </p>
    </footer>
  );
}
