import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Không có quyền truy cập | CWMS",
};

export default function NotAuthorizedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
