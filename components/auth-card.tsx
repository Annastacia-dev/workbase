import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AuthCardProps = {
  title: string;
  description: string;
  children?: React.ReactNode;
  footer?: { href: string; label: string };
};

export function AuthCard({
  title,
  description,
  children,
  footer,
}: AuthCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription className="break-words">{description}</CardDescription>
      </CardHeader>
      {children ? <CardContent>{children}</CardContent> : null}
      {footer ? (
        <CardFooter className="justify-center text-sm">
          <Link
            href={footer.href}
            className="font-medium underline-offset-4 hover:underline"
          >
            {footer.label}
          </Link>
        </CardFooter>
      ) : null}
    </Card>
  );
}
