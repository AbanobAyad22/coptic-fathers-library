import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { CopticWord } from "@/components/CopticWord";
import { fathersQuery } from "@/lib/queries";

const LINK = "inline-block py-1.5 hover:text-gold";

export function SiteFooter() {
  const { data: fathers = [] } = useQuery(fathersQuery());

  return (
    <footer className="mt-12 border-t bg-card/60">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-4 py-10 text-sm md:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-foreground">مكتبة الآباء</p>
          <CopticWord className="mt-2 h-4 w-auto text-gold" />
          <p className="mt-1 text-sm font-semibold text-gold">أنا هو نور العالم</p>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            تراث آباء الكنيسة القبطية المعاصرين في مكان واحد منظم وسهل التصفح.
          </p>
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
