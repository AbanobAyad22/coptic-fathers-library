import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-bold">تعذر تحميل الصفحة</h1>
      <p className="mt-2 text-sm text-muted-foreground">حدث خطأ غير متوقع. حاول مرة أخرى.</p>
      <Button
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        إعادة المحاولة
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-bold">الصفحة غير موجودة</h1>
      <p className="mt-2 text-sm text-muted-foreground">ربما حُذف هذا المحتوى أو تغيّر رابطه.</p>
      <Button className="mt-6" asChild>
        <Link to="/">العودة للرئيسية</Link>
      </Button>
    </div>
  );
}

export function EmptyState({ children }: { children: string }) {
  return (
    <p className="rounded-xl border border-dashed bg-card/50 px-4 py-10 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

export function PageContainer({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">{children}</div>;
}
