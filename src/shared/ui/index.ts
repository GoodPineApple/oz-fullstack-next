// 화면 부품 — 기능 · 화면은 여기서 꺼내 씁니다 : import { Button, Card } from "@/shared/ui";
//   shadcn/ui 부품(같은 모양 · 같은 이름) : alert · badge · button · card · input · label · table · textarea
//     더 받으려면 npx shadcn@latest add dialog — components.json이 이 폴더(@/shared/ui)에 넣음
//   이 저장소의 부품(shadcn/ui 부품을 묶은 것) : async-content · avatar · banner · button-link · empty-state · field · page · section · spinner
// 모아 보기 : npm run dev → /dev/ui
export { Alert, AlertDescription, AlertTitle } from "./alert";
export { AsyncContent, ErrorAlert } from "./async-content";
export { Avatar } from "./avatar";
export { Badge, badgeVariants } from "./badge";
export { Banner } from "./banner";
export { Button, buttonVariants, type ButtonProps } from "./button";
export { ButtonLink } from "./button-link";
export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";
export { EmptyState } from "./empty-state";
export { Field } from "./field";
export { Input } from "./input";
export { Label } from "./label";
export { Page } from "./page";
export { Section } from "./section";
export { Spinner } from "./spinner";
export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";
export { Textarea } from "./textarea";
