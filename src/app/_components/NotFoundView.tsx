import { paths } from "@/shared/config/paths";
import { ButtonLink } from "@/shared/ui";

/** 없는 주소 · 없는 글 · 없는 앨범 · 없는 사람 — app/not-found.tsx와 화면들이 같이 씀 */
export function NotFoundView() {
  return (
    <section className="py-12 text-center">
      <p className="text-5xl font-bold text-muted-foreground/50">404</p>
      <h1 className="mt-4 text-xl font-semibold">없는 페이지입니다</h1>
      <ButtonLink variant="link" href={paths.home()} className="mt-6">
        글 목록으로
      </ButtonLink>
    </section>
  );
}
