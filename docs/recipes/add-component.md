# 화면 부품 만들기 · shadcn/ui 부품 더하기 · 색 바꾸기

## 어디에 둘까

| 무엇 | 자리 | 예 |
|---|---|---|
| 여러 기능이 같이 쓰는 모양 — 데이터를 모름 | `src/shared/ui` | Button · Card · Field · Badge |
| 한 기능의 데이터를 그리는 부품 | `src/features/<이름>/components` | PostCard · CommentList · PhotoGrid |
| 화면 한 장 — 훅을 부르고 부품을 조립 | `src/app/<주소>/_components/…Screen.tsx` | HomeScreen · AlbumScreen |

기능의 부품은 props로만 그립니다. store · hooks · api를 import하면 층 검사가 막습니다. 데이터는 화면이 훅에서 받아 넘깁니다. 입력 칸처럼 상태가 있는 부품은 맨 위에 `"use client"`를 둡니다.

## shadcn/ui 부품 더하기

```bash
npx shadcn@latest add dialog
```

`components.json`의 aliases(`"ui": "@/shared/ui"`)대로 `src/shared/ui/dialog.tsx`가 생깁니다(파일 이름은 shadcn/ui처럼 kebab-case). 이어서 :

1. `src/shared/ui/index.ts`에 export 한 줄 — 쓰는 곳은 `import { Dialog } from "@/shared/ui"`
2. 부품이 받는 패키지(예 : `@radix-ui/react-dialog`)가 package.json에 더해졌는지 보고 까닭을 `docs/DECISIONS.md`에 한 줄
3. `/dev/ui`(`src/app/dev/ui/_components/UiGalleryScreen.tsx`)에 한 줄 더해 `npm run dev`에서 모양 확인

지금 있는 부품(button · card · input · textarea · label · badge · alert · table)은 CLI 없이 같은 모양으로 적은 것입니다. 같은 이름을 다시 add 하면 이미 있는 파일을 덮어쓸지 정해야 하고, 덮어쓰면 이 저장소에서 더한 것(예 : alert의 warning 갈래)이 빠지므로 차이를 보고 정합니다.

## 이 저장소의 부품 — Badge를 예로 본 모양

```tsx
// src/shared/ui/badge.tsx
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils";

const badgeVariants = cva("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium", {
  variants: {
    variant: {
      default: "border-transparent bg-primary text-primary-foreground",
      outline: "text-foreground",
      destructive: "border-transparent bg-destructive text-white",
    },
  },
  defaultVariants: { variant: "default" },
});

function Badge({ className, variant, ...props }: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
```

지키는 것 :

1. **HTML 속성을 그대로 받음** — `ComponentProps<"span">`을 이어받고 `...props`로 넘김(onClick · aria-* · id …)
2. **className은 덧붙임** — `cn(기본, className)`. 겹치는 Tailwind 클래스는 뒤의 것(밖에서 준 것)이 이김
3. **갈래는 cva** — 색 · 크기처럼 정해진 갈래는 variants로. 이름은 shadcn/ui와 같게(`default` · `outline` · `destructive` …)
4. **색은 토큰** — `bg-primary` · `text-muted-foreground`처럼 토큰 이름만. `bg-slate-900` 같은 팔레트 색을 부품에 직접 쓰지 않음
5. **내보내기 · 모아 보기** — `index.ts`에 한 줄, `/dev/ui`에 한 줄
6. **여러 부품을 묶은 것**(Field · Page · AsyncContent처럼)은 shadcn/ui 부품을 import해서 만들고, 파일 맨 위 주석에 「이 저장소의 부품」이라고 적음

## 기능의 부품

- 데이터는 모델 타입으로 받음 — `{ post: Post }`
- 사용자의 동작은 함수 props로 — `onDelete?: () => void`. 함수가 없으면 단추를 그리지 않음(보일지는 화면이 `can`으로 정하고, 막는 것은 서버의 services — 예 : `PhotoGrid`의 `canDelete` · `onDelete`)
- 다른 기능의 부품이 들어갈 자리는 `ReactNode`로 — `PostArticle`의 `author`, `CommentList`의 `renderAuthor`에 화면이 `<UserName>`을 넣음. 기능끼리는 서로 import하지 않음
- 입력 칸의 글자 수는 모델에서 — `maxLength={postModel.fields.title.maxLength}`
- 링크는 `next/link`, 주소는 `paths`에서 — `<Link href={paths.post(post.id)}>`

## 색 바꾸기

`src/app/globals.css`의 `:root`(밝은 화면) · `.dark`(어두운 화면) 값만 고칩니다. 예 : 주 버튼을 파란색으로

```css
:root {
  --primary: oklch(0.546 0.245 262.881); /* blue-600 */
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.546 0.245 262.881);
}
```

토큰 이름은 shadcn/ui의 체계(DAY 32)입니다. 새 토큰을 더하려면 `:root`에 `--success: …`, `@theme inline`에 `--color-success: var(--success);`를 적으면 `bg-success` · `text-success`를 바로 씁니다(이 저장소의 `--warning`처럼).
