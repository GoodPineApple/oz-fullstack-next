"use client";

import { UserList, useUserList } from "@/features/users";
import { AsyncContent, EmptyState, Page } from "@/shared/ui";

/** /users — 사람 목록(이름 가나다) */
export function UsersScreen() {
  const users = useUserList();

  return (
    <Page title="사람">
      <AsyncContent state={users} empty={<EmptyState title="아직 가입한 사람이 없습니다." />}>
        {(items) => <UserList users={items} />}
      </AsyncContent>
    </Page>
  );
}
