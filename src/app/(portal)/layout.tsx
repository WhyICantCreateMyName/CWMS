import React from "react";
import PortalHeader from "@/components/core/customer-portal/header/PortalHeader";
import PortalFooter from "@/components/core/customer-portal/footer/PortalFooter";

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="portal-subsystem min-h-screen bg-gray-50 dark:bg-gray-dark flex flex-col transition-colors duration-300">
      <PortalHeader />
      <main className="flex-grow">
        {children}
      </main>
      <PortalFooter />
    </div>
  );
}
