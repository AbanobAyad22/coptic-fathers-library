import { createFileRoute } from "@tanstack/react-router";

const DESCRIPTION = "هدف مكتبة الآباء، وملاحظة حقوق النشر: كل المحتوى منسوب لأصحابه مع ذكر المصدر.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "عن الموقع — مكتبة الآباء" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "عن الموقع — مكتبة الآباء" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">عن الموقع</h1>

      <section className="mt-8">
        <h2 className="text-xl font-bold">هدف الموقع</h2>
        <p className="reading mt-3 text-muted-foreground">
          «مكتبة الآباء» موقع مسيحي أرثوذكسي يهدف إلى جمع تراث بعض آباء الكنيسة القبطية المعاصرين في
          مكان واحد منظم وسهل التصفح: كتبهم وعظاتهم ومقالاتهم وتأملاتهم وأقوالهم، ليكون في متناول كل
          من يطلب المنفعة الروحية.
        </p>
      </section>

      <section className="mt-8 rounded-xl border-2 border-gold/60 bg-card p-5">
        <h2 className="text-xl font-bold">حقوق النشر</h2>
        <ul className="reading mt-3 list-disc space-y-2 pr-5 text-muted-foreground">
          <li>كل المحتوى المنشور هنا منسوب لأصحابه، ولا يدّعي الموقع ملكيته.</li>
          <li>يظهر مع كل محتوى اسم الأب والمصدر المأخوذ منه، ورابط المصدر متى توفر.</li>
          <li>حقوق النشر محفوظة لأصحابها الأصليين من مؤلفين وأديرة وكنائس ودور نشر.</li>
          <li>الموقع غير تجاري، وهدفه المنفعة الروحية فقط.</li>
          <li>إن كنت صاحب حق وترى أن محتوى ما يجب تعديله أو حذفه، فسيُستجاب لطلبك.</li>
        </ul>
      </section>
    </div>
  );
}
