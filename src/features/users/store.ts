import { api } from "@/api";
import { userOrder } from "@/models";
import { createReadStore } from "@/shared/data/resourceStore";
import { defineStore } from "@/shared/data/storeContext";

/** 사람 — 읽기만(프로필은 가입할 때 만들어짐) */
export const usersStore = defineStore("users", () => createReadStore(api.users, { order: userOrder }));

/** 이 store를 쓰는 화면을 감쌈 — app/providers.tsx가 한 번 놓음 */
export const UsersProvider = usersStore.Provider;
