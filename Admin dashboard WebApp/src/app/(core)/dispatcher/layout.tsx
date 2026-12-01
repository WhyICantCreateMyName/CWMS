"use client";

import { useAuthContext } from "@/context/AuthContext";
import React from "react";
import { notFound } from "next/navigation";
import PageSpinner from "@/components/common/PageSpinner";

export default function DispatcherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuthContext();

  if (isLoading) return <PageSpinner />;

  if (user?.role?.roleName !== "Dispatcher") {
    notFound();
    return null;
  }

  return <>{children}</>;
}
