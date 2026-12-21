import Link from "next/link";
import type { ComponentProps } from "react";
import { Button, type ButtonProps } from "./button";

type ButtonLinkProps = ComponentProps<typeof Link> & Pick<ButtonProps, "variant" | "size">;

/** 버튼 모양의 링크 — <Button asChild><Link …/></Button>를 한 줄로(다른 주소로 옮길 때는 Button 대신 이것) */
function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return (
    <Button asChild variant={variant} size={size} className={className}>
      <Link {...props} />
    </Button>
  );
}

export { ButtonLink };
