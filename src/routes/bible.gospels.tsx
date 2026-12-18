import { createFileRoute, Link } from "@tanstack/react-router";

import { PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { GOSPEL_COLUMNS, HARMONY, refChapter } from "@/lib/bible-harmony";

export const Route = createFileRoute("/bible/gospels")({
  head: () => ({
    meta: [
      { title: "جدول الأناجيل المتوازية — مكتبة الآباء" },
      {
        name: "description",
        content:
          "المواضع المتشابهة في أناجيل متى ومرقس ولوقا ويوحنا في جدول واحد مع روابط الأصحاحات.",
      },
    ],
  }),
  component: GospelsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function GospelsPage() {
  return (
    <PageContainer>
      <nav className="mb-3 text-sm text-muted-foreground" aria-label="مسار التنقل">
        <Link to="/bible" className="hover:text-gold">
          الكتاب المقدس
        </Link>
        {" / "}
        <Link to="/bible/plan" className="hover:text-gold">
          خطة القراءة
        </Link>
      </nav>
      <h1 className="text-2xl font-bold">جدول الأناجيل المتوازية</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        الأحداث والتعاليم المتشابهة في الأناجيل الأربعة. اضغط أي مرجع لتفتح الأصحاح.
      </p>

      <div className="mt-5 space-y-6">
        {HARMONY.map((section) => (
          <section key={section.name}>
            <h2 className="mb-2 font-bold text-gold">{section.name}</h2>
            <div className="overflow-x-auto rounded-xl border bg-card shadow-soft">
              <table className="w-full min-w-[34rem] text-sm">
                <thead className="bg-muted/60 text-xs">
                  <tr>
                    <th scope="col" className="p-2 text-start">
                      الحدث
                    </th>
                    {GOSPEL_COLUMNS.map((g) => (
                      <th key={g.key} scope="col" className="p-2 text-center">
                        {g.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.rows.map((row) => (
                    <tr key={row.title} className="border-t">
                      <th scope="row" className="p-2 text-start font-semibold">
                        {row.title}
                      </th>
                      {GOSPEL_COLUMNS.map((g) => {
                        const ref = row[g.key];
                        return (
                          <td key={g.key} className="p-2 text-center" dir="ltr">
                            {ref ? (
                              <Link
                                to="/bible/$book/$chapter"
                                params={{ book: String(g.book), chapter: String(refChapter(ref)) }}
                                className="font-semibold hover:text-gold"
                              >
                                {ref}
                              </Link>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </PageContainer>
  );
}
