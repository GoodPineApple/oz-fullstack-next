import type { User } from "@/models";
import { UserCard } from "./UserCard";

/** 사람 목록 — 두 줄 격자 */
export function UserList({ users }: { users: User[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {users.map((user) => (
        <li key={user.id}>
          <UserCard user={user} />
        </li>
      ))}
    </ul>
  );
}
