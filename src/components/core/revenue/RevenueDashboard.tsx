"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import { StatisticApi } from "@/services";
import {
  DollarSign,
  TrendingUp,
  Percent,
  FileText,
  Filter,
  Calendar,
  ArrowUpRight,
  PieChart,
  Activity,
  Download,
  Users
} from "lucide-react";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

const CHARGE_LABELS: Record<string, string> = {
  "LoLo_20ft": "Nâng hạ LoLo 20ft",
  "LoLo_40ft": "Nâng hạ LoLo 40ft/45ft",
  "LoLo_45ft": "Nâng hạ LoLo 45ft",
  "Storage_Tier1": "Lưu bãi Bậc 1",
  "Storage_Tier2": "Lưu bãi Bậc 2",
  "Storage_Tier3": "Lưu bãi Bậc 3",
  "Reefer_Power": "Cắm điện container lạnh",
  "Transport_Internal": "Vận chuyển nội bộ bãi",
};

const CHARGE_COLORS: Record<string, string> = {
  "LoLo_20ft": "#6366F1",          // Violet/Indigo sáng
  "LoLo_40ft": "#EC4899",          // Hot Pink tương phản cực mạnh
  "LoLo_45ft": "#14B8A6",          // Teal (Xanh ngọc lục bảo) sáng
  "Storage_Tier1": "#3B82F6",       // Blue rực rỡ
  "Storage_Tier2": "#10B981",       // Emerald Green tươi mát
  "Storage_Tier3": "#EF4444",       // Vivid Red (Màu đỏ cảnh báo - lưu bãi quá hạn nặng)
  "Reefer_Power": "#8B5CF6",        // Bright Purple rực rỡ
  "Transport_Internal": "#F59E0B",  // Amber ấm áp
};

export default function RevenueDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchRevenue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await StatisticApi.getRevenueStatistics(startDate || undefined, endDate || undefined);
      if (res.data) {
        setStats(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch revenue statistics:", err);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  const handleReset = () => {
    setStartDate("");
    setEndDate("");
  };

  const summary = stats?.summary ?? {
    totalPaidAmount: 0,
    totalUnpaidAmount: 0,
    totalInvoiceCount: 0,
    paidInvoiceCount: 0,
    unpaidInvoiceCount: 0,
    collectionRatePercent: 0,
  };

  const formatVND = (value: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(value);
  };

  // 1. Column Chart for Monthly Growth
  const monthlyData = stats?.revenueByMonth ?? [];
  const monthlyChartOptions: ApexOptions = {
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "bar",
      height: 320,
      toolbar: { show: false },
    },
    plotOptions: {
      bar: {
        borderRadius: 6,
        columnWidth: "40%",
      },
    },
    dataLabels: { enabled: false },
    stroke: { show: true, width: 2, colors: ["transparent"] },
    xaxis: {
      categories: monthlyData.map((m: any) => m.label),
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      title: { text: "Doanh thu (VND)" },
      labels: {
        formatter: (value) => {
          if (value >= 1e9) return `${(value / 1e9).toFixed(1)}B`;
          if (value >= 1e6) return `${(value / 1e6).toFixed(0)}M`;
          return value.toLocaleString();
        },
      },
    },
    fill: {
      opacity: 1,
      colors: ["#3B82F6"],
    },
    tooltip: {
      y: {
        formatter: (value) => formatVND(value),
      },
    },
  };
  const monthlyChartSeries = [
    {
      name: "Doanh thu thực tế",
      data: monthlyData.map((m: any) => m.totalAmount),
    },
  ];

  // 2. Pie Chart for Service Distribution
  const serviceData = stats?.revenueByService ?? [];
  const pieChartOptions: ApexOptions = {
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "donut",
      height: 320,
    },
    labels: serviceData.map((s: any) => CHARGE_LABELS[s.chargeType] ?? s.chargeType),
    colors: serviceData.map((s: any) => CHARGE_COLORS[s.chargeType] ?? "#6B7280"),
    legend: { position: "bottom" },
    dataLabels: { enabled: false },
    plotOptions: {
      pie: {
        donut: {
          size: "70%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Tổng doanh thu",
              fontSize: "12px",
              fontWeight: 500,
              color: "#6B7280",
              formatter: () => formatVND(summary.totalPaidAmount),
            },
          },
        },
      },
    },
    tooltip: {
      y: {
        formatter: (value) => formatVND(value),
      },
    },
  };
  const pieChartSeries = serviceData.map((s: any) => s.totalAmount);

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white/90">
            Báo cáo tài chính & Doanh thu
          </h2>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
            Theo dõi, phân tích dòng doanh thu từ các hoạt động dịch vụ cảng biển
          </p>
        </div>

        {/* Dynamic Filters */}
        <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-gray-800 p-3 rounded-2xl">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <input
              type="date"
              className="text-xs bg-transparent border-0 text-gray-700 dark:text-gray-300 focus:ring-0 p-0"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <span className="text-gray-300 dark:text-gray-700">|</span>
          <div className="flex items-center gap-2">
            <input
              type="date"
              className="text-xs bg-transparent border-0 text-gray-700 dark:text-gray-300 focus:ring-0 p-0"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {(startDate || endDate) && (
            <>
              <span className="text-gray-300 dark:text-gray-700">|</span>
              <button
                onClick={handleReset}
                className="text-xs font-semibold text-red-500 hover:text-red-600 transition-colors"
              >
                Đặt lại
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Metrics Cards Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Paid Revenue */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] relative overflow-hidden group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center text-blue-500">
              <DollarSign className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/30 text-blue-500 flex items-center gap-1">
              Thực tế <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">DOANH THU ĐÃ THU</p>
          <h3 className="text-2xl font-bold text-gray-800 dark:text-white/95 mt-1.5 break-all">
            {formatVND(summary.totalPaidAmount)}
          </h3>
        </div>

        {/* Unpaid Revenue */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center text-amber-500">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/30 text-amber-500">
              Chờ thu
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">PHẢI THU (CHƯA THANH TOÁN)</p>
          <h3 className="text-2xl font-bold text-gray-800 dark:text-white/95 mt-1.5 break-all">
            {formatVND(summary.totalUnpaidAmount)}
          </h3>
        </div>

        {/* Collection Rate */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center text-emerald-500">
              <Percent className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-500">
              Hiệu suất
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">TỶ LỆ THU HỒI CÔNG NỢ</p>
          <h3 className="text-2xl font-bold text-gray-800 dark:text-white/95 mt-1.5">
            {summary.collectionRatePercent}%
          </h3>
        </div>

        {/* Invoice Summary */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center text-purple-500">
              <FileText className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/30 text-purple-500">
              Giao dịch
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">TỔNG HÓA ĐƠN ĐÃ LẬP</p>
          <h3 className="text-2xl font-bold text-gray-800 dark:text-white/95 mt-1.5">
            {summary.totalInvoiceCount} <span className="text-xs font-normal text-gray-400">({summary.paidInvoiceCount} đã trả)</span>
          </h3>
        </div>
      </div>

      {/* ── Charts Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Revenue Chart */}
        <div className="lg:col-span-2 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
                Xu hướng doanh thu
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">Biểu đồ tổng hợp doanh thu dịch vụ theo từng tháng</p>
            </div>
            <Activity className="w-5 h-5 text-gray-400" />
          </div>

          {loading ? (
            <div className="h-80 animate-pulse bg-gray-100 dark:bg-gray-800 rounded-xl" />
          ) : monthlyData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-80 text-gray-400">
              Không có dữ liệu trong khoảng thời gian lọc
            </div>
          ) : (
            <ReactApexChart options={monthlyChartOptions} series={monthlyChartSeries} type="bar" height={320} />
          )}
        </div>

        {/* Service Type Donut Chart */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
                Phân bố theo dịch vụ
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">Tỷ trọng doanh thu theo từng nhóm nghiệp vụ</p>
            </div>
            <PieChart className="w-5 h-5 text-gray-400" />
          </div>

          {loading ? (
            <div className="h-80 animate-pulse bg-gray-100 dark:bg-gray-800 rounded-xl" />
          ) : serviceData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-80 text-gray-400">
              Không có dữ liệu đóng góp
            </div>
          ) : (
            <ReactApexChart options={pieChartOptions} series={pieChartSeries} type="donut" height={320} />
          )}
        </div>
      </div>

      {/* ── Top Customers Table ── */}
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
              Top 5 Khách hàng đóng góp lớn nhất
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Danh sách các doanh nghiệp vận tải có doanh thu phát sinh cao nhất
            </p>
          </div>
          <Users className="w-5 h-5 text-gray-400" />
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse bg-gray-100 dark:bg-gray-800 rounded-lg" />
            ))}
          </div>
        ) : !stats?.topCustomers || stats.topCustomers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            Không tìm thấy doanh nghiệp nào có phát sinh hóa đơn
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-white/[0.01]">
                  <th className="py-3 px-5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Doanh nghiệp</th>
                  <th className="py-3 px-5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Mã Khách hàng</th>
                  <th className="py-3 px-5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Số lượng Hóa đơn</th>
                  <th className="py-3 px-5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Tổng Doanh thu chi trả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {stats.topCustomers.map((cust: any, index: number) => (
                  <tr key={cust.customerId} className="hover:bg-gray-50 dark:hover:bg-white/[0.01] transition-colors">
                    <td className="py-3.5 px-5 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-950/20 text-blue-500 font-bold text-xs flex items-center justify-center">
                          {index + 1}
                        </span>
                        {cust.companyName || "Doanh nghiệp vãng lai"}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-center text-xs font-mono text-gray-500 dark:text-gray-400">
                      {cust.customerId.slice(0, 8)}...
                    </td>
                    <td className="py-3.5 px-5 text-center text-sm font-medium text-gray-600 dark:text-gray-400">
                      {cust.invoiceCount}
                    </td>
                    <td className="py-3.5 px-5 text-right text-sm font-bold text-blue-600 dark:text-blue-400">
                      {formatVND(cust.totalPaid)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
