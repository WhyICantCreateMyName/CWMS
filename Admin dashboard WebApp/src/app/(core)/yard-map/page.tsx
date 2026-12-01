import React from "react";
import YardMap from "@/components/core/yard-map";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bản đồ bãi | CWMS",
  description: "Theo dõi vị trí tài xế thời gian thực trên bản đồ bãi container",
};

export default function AdminYardMapPage() {
  return (
    <div className="grid grid-cols-1 gap-6">
      <YardMap />
    </div>
  );
}
