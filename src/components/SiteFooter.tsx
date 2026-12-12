import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t bg-card/60">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-center text-sm text-muted-foreground">
        <p>كل المحتوى منسوب لأصحابه مع ذكر المصدر.</p>
        <p>
          <Link to="/about" className="font-semibold text-foreground hover:text-gold">
            عن الموقع وحقوق النشر
          </Link>
        </p>
      </div>
    </footer>
  );
}
