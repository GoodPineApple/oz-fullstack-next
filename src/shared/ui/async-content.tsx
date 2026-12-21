import type { ReactNode } from "react";
import type { Loadable } from "@/shared/data/loadable";
import { Alert, AlertDescription } from "./alert";
import { Spinner } from "./spinner";

interface AsyncContentProps<T> {
  /** store에서 받은 값 — { data, status, error } */
  state: Loadable<T>;
  /** 데이터가 있을 때 그릴 것 */
  children: (data: NonNullable<T>) => ReactNode;
  /** 다 받았는데 비었을 때(빈 목록 · 없는 항목) — 예 : <EmptyState> */
  empty?: ReactNode;
  /** 받는 중일 때 — 기본은 <Spinner> */
  loading?: ReactNode;
}

/**
 * 불러오는 값을 그리는 차례를 한 곳에 — 받는 중 · 오류 · 비었음 · 데이터.
 * 화면마다 if 네 줄을 반복하지 않게 합니다.
 *
 *   <AsyncContent state={posts} empty={<EmptyState title="아직 글이 없습니다." />}>
 *     {(items) => <PostList posts={items} />}
 *   </AsyncContent>
 */
export function AsyncContent<T>({ state, children, empty = null, loading }: AsyncContentProps<T>) {
  const { data, status, error } = state;
  const hasData = data !== null && data !== undefined && !(Array.isArray(data) && data.length === 0);

  if (!hasData) {
    if (status === "error") return <ErrorAlert message={error} />;
    if (status === "idle" || status === "loading") return <>{loading ?? <Spinner />}</>;
    return <>{empty}</>;
  }
  return (
    <>
      {status === "error" && <ErrorAlert message={error} className="mb-4" />}
      {children(data as NonNullable<T>)}
    </>
  );
}

/** 오류 문장 하나 — <Alert variant="destructive">를 짧게 */
export function ErrorAlert({ message, className }: { message: string | null; className?: string }) {
  if (!message) return null;
  return (
    <Alert variant="destructive" className={className}>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
