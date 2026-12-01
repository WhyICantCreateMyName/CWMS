"use client";

import React, { useState, useEffect } from "react";
import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
import ContainerHistoryHeader from "./TableHeader";
import ContainerHistoryRow from "./TableRow";
import { useContainerHistory, useInventoryLedgers } from "@/hooks/useInventoryLedger";
import Pagination from "@/components/tables/Pagination";
import { Loader2 } from "lucide-react";
import dynamic from "next/dynamic";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { useLoading } from "@/context/LoadingContext";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

interface ContainerHistoryTableProps {
  isoCode: string;
}

export default function ContainerHistoryTable({ isoCode }: ContainerHistoryTableProps) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const { data, isLoading } = useContainerHistory(isoCode, page, limit);
  const { data: ledgersData } = useInventoryLedgers({ isoCode, limit: 1 });
  const { showLoading, hideLoading } = useLoading();

  const cargoType = ledgersData?.data?.[0]?.cargoType;



  useEffect(() => {
    if (isLoading) showLoading();
    else hideLoading();
  }, [isLoading, showLoading, hideLoading]);

  const chartData = [...(data?.data || [])].reverse();

  const chartOptions: any = {
    colors: ["#465fff", "#ff9c00"],
    chart: {
      fontFamily: "Inter, sans-serif",
      height: 350,
      type: "line",
      toolbar: { show: false },
    },
    stroke: { curve: "straight", width: [2, 2] },
    fill: { type: "solid", opacity: 1 },
    markers: { size: 4, strokeWidth: 0, hover: { size: 6 } },
    grid: { borderColor: "#f1f1f1", strokeDashArray: 3, xaxis: { lines: { show: false } } },
    xaxis: {
      categories: chartData.map((d: any) => new Date(d.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })),
      labels: { style: { colors: "#64748b", fontSize: "12px" } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: { style: { colors: "#64748b", fontSize: "12px" } },
    },
    legend: { position: "top", horizontalAlign: "right" },
    tooltip: { x: { format: "dd/MM/yy HH:mm" } },
  };

  const series = [
    { name: "Nhiệt độ (°C)", data: chartData.map((d: any) => d.temperature) },
    { name: "Độ ẩm (%)", data: chartData.map((d: any) => d.humidity) },
  ];

  return (
    <>
      <PageBreadcrumb pageTitle={`Lịch sử Container: ${isoCode}`} />

      <div className="space-y-6">
        <ComponentCard title="Biểu đồ biến động" desc="Trực quan hóa dữ liệu cảm biến trong kỳ">
          <div className="min-h-[350px] w-full flex items-center justify-center">
            {!isLoading && <ReactApexChart options={chartOptions} series={series} type="line" height={350} className="w-full" />}
          </div>
        </ComponentCard>

        <ComponentCard title="Nhật ký cảm biến" desc="Lịch sử chi tiết nhiệt độ, độ ẩm và cảnh báo">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
            <div className="max-w-full overflow-x-auto">
              <div className="min-w-[600px]">
                <Table>
                  <ContainerHistoryHeader />
                  <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                    {data?.data && data.data.length > 0 ? (
                      data.data.map((item: any, index: number) => (
                        <ContainerHistoryRow
                          key={index}
                          item={item}
                          NO={(page - 1) * limit + index + 1}
                          cargoType={cargoType}
                        />
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                          {isLoading ? "Đang tải dữ liệu..." : "Không tìm thấy dữ liệu lịch sử cho container này."}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {data && data.total > 0 && (
              <Pagination
                id="container-history"
                currentPage={page}
                totalItems={data.total}
                limit={limit}
                onPageChange={setPage}
                onLimitChange={setLimit}
              />
            )}
          </div>
        </ComponentCard>
      </div>
    </>
  );
}
