import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { authStore } from "./store";

/** 앱이 켜질 때 한 번(app/providers.tsx) — 로그인 상태를 구독하고, 꺼질 때 끝냄 */
export function useAuthListener() {
  const store = authStore.useStoreApi();
  useEffect(() => store.getState().listen(), [store]);
}

/** 로그인한 나(없으면 null)와 처음 확인이 끝났는지 */
export function useSession() {
  return authStore.useStore(useShallow((state) => ({ user: state.user, ready: state.ready })));
}

/**
 * 로그인한 나 — 없으면 null. 단추를 보일지는 src/models/policies.ts의 can으로 :
 *   const me = useCurrentUser();  me !== null && can.updatePost(me, post)
 * 막는 것은 서버의 services(같은 can) — 화면은 보일지만 정함
 */
export function useCurrentUser() {
  return authStore.useStore((state) => state.user);
}

/** 가입 · 로그인 · 로그아웃과 요청 상태 */
export function useAuthActions() {
  const actions = authStore.useStore(
    useShallow((state) => ({
      signUp: state.signUp,
      signIn: state.signIn,
      signOut: state.signOut,
      pending: state.status === "loading",
      error: state.error,
      clearError: state.clearError,
    })),
  );

  // 로그인 · 가입 화면을 열 때 지난 오류 문장을 지움
  const { clearError } = actions;
  useEffect(() => {
    clearError();
  }, [clearError]);

  return actions;
}
