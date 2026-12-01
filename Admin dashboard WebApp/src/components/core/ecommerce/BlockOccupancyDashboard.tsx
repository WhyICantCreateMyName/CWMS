"use client";

import { Package, Warehouse, BarChart2, Ship, AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import React, { useEffect, useState, useCallback } from "react";
import { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import { BlockOccupancyInterface, YardInterface } from "@/types";
import { BlockApi, YardApi } from "@/services";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Màu gradient theo % lấp đầy */
function getOccupancyColor(rate: number): string {
  if (rate >= 90) return "#EF4444"; // đỏ — nguy hiểm
  if (rate >= 70) return "#F59E0B"; // cam — cảnh báo
  if (rate >= 40) return "#465FFF"; // xanh brand — bình thường
  return "#10B981"; // xanh lá — còn nhiều chỗ
}

/** Label trạng thái */
function getOccupancyLabel(rate: number): string {
  if (rate >= 90) return "Gần đầy";
  if (rate >= 70) return "Cao";
  if (rate >= 40) return "Trung bình";
  return "Còn trống";
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component: Radial card cho từng block
// ─────────────────────────────────────────────────────────────────────────────

interface BlockCardProps {
  block: BlockOccupancyInterface.BlockOccupancy;
}

function BlockOccupancyCard({ block }: BlockCardProps) {
  const color = getOccupancyColor(block.occupancyRate);
  const label = getOccupancyLabel(block.occupancyRate);
  const pct = Math.min(block.occupancyRate, 100);

  const options: ApexOptions = {
    colors: [color],
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "radialBar",
      height: 160,
      sparkline: { enabled: true },
    },
    plotOptions: {
      radialBar: {
        startAngle: -90,
        endAngle: 90,
        hollow: { size: "65%" },
        track: {
          background: "var(--color-track, #E4E7EC)",
          strokeWidth: "100%",
        },
        dataLabels: {
          name: { show: false },
          value: {
            fontSize: "20px",
            fontWeight: "700",
            offsetY: -10,
            color: "inherit",
            formatter: (val) => `${val}%`,
          },
        },
      },
    },
    fill: { type: "solid", colors: [color] },
    stroke: { lineCap: "round" },
    labels: ["Lấp đầy"],
  };

  // Tổng container đang IN_YARD
  const totalContainers = block.containerCounts.reduce((s, c) => s + c.count, 0);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] flex flex-col gap-3 hover:shadow-md transition-shadow duration-200">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-base font-semibold text-gray-800 dark:text-white/90">
            {block.blockName}
          </h4>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            {block.maxBays} Bay × {block.maxRows} Row × {block.maxTiers} Tier
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className="text-xs font-medium px-2.5 py-1 rounded-full"
            style={{ backgroundColor: `${color}18`, color }}
          >
            {label}
          </span>
          <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">
            {block.preferredSizeTeu >= 2.0 ? "40ft+" : "20ft"} prefer
          </span>
        </div>
      </div>

      {/* Radial chart */}
      <div className="flex justify-center -my-2">
        <ReactApexChart
          options={options}
          series={[parseFloat(pct.toFixed(2))]}
          type="radialBar"
          height={160}
        />
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-2 pt-1 border-t border-gray-100 dark:border-gray-800">
        <div className="text-center">
          <p className="text-[11px] text-gray-400 dark:text-gray-500">Capacity</p>
          <p className="text-sm font-semibold text-gray-700 dark:text-white/80">
            {block.capacityTeu.toLocaleString()} TEU
          </p>
          <p className="text-[10px] text-gray-400 dark:text-gray-500">
            {block.totalSlots} slot × {block.preferredSizeTeu >= 2.0 ? 2 : 1}
          </p>
        </div>
        <div className="text-center border-x border-gray-100 dark:border-gray-800">
          <p className="text-[11px] text-gray-400 dark:text-gray-500">Occupied</p>
          <p className="text-sm font-semibold" style={{ color }}>
            {block.occupiedTeu.toLocaleString()} TEU
          </p>
        </div>
        <div className="text-center">
          <p className="text-[11px] text-gray-400 dark:text-gray-500">Containers</p>
          <p className="text-sm font-semibold text-gray-700 dark:text-white/80">
            {totalContainers}
          </p>
        </div>
      </div>

      {/* Container breakdown by size */}
      {block.containerCounts.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {block.containerCounts.map((c) => (
            <span
              key={c.sizeType}
              className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300"
            >
              {c.sizeType}: {c.count}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component: Summary metrics row
// ─────────────────────────────────────────────────────────────────────────────

interface SummaryProps {
  blocks: BlockOccupancyInterface.BlockOccupancy[];
}

function OccupancySummary({ blocks }: SummaryProps) {
  const totalCapacity = blocks.reduce((s, b) => s + b.capacityTeu, 0);
  const totalOccupied = blocks.reduce((s, b) => s + b.occupiedTeu, 0);
  const overallRate = totalCapacity > 0
    ? parseFloat(((totalOccupied / totalCapacity) * 100).toFixed(2))
    : 0;
  const totalContainers = blocks.reduce(
    (s, b) => s + b.containerCounts.reduce((ss, c) => ss + c.count, 0), 0
  );
  const criticalBlocks = blocks.filter((b) => b.occupancyRate >= 90).length;

  const metrics = [
    {
      label: "Tổng Capacity",
      value: `${totalCapacity.toLocaleString()} TEU`,
      icon: <Package className="w-5 h-5" />,
      color: "#465FFF",
    },
    {
      label: "Đang lưu trữ",
      value: `${totalOccupied.toLocaleString()} TEU`,
      icon: <Warehouse className="w-5 h-5" />,
      color: getOccupancyColor(overallRate),
    },
    {
      label: "Tỷ lệ lấp đầy",
      value: `${overallRate}%`,
      icon: <BarChart2 className="w-5 h-5" />,
      color: getOccupancyColor(overallRate),
    },
    {
      label: "Containers",
      value: totalContainers.toLocaleString(),
      icon: <Ship className="w-5 h-5" />,
      color: "#10B981",
    },
    {
      label: "Block gần đầy",
      value: `${criticalBlocks} / ${blocks.length}`,
      icon: <AlertTriangle className="w-5 h-5" />,
      color: criticalBlocks > 0 ? "#EF4444" : "#10B981",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
      {metrics.map((m) => (
        <div
          key={m.label}
          className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]"
        >
          <div className="flex items-center gap-2 mb-2">
            <span style={{ color: m.color }}>{m.icon}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">{m.label}</span>
          </div>
          <p
            className="text-xl font-bold"
            style={{ color: m.color }}
          >
            {m.value}
          </p>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component: Bar chart so sánh các block
// ─────────────────────────────────────────────────────────────────────────────

interface CompareChartProps {
  blocks: BlockOccupancyInterface.BlockOccupancy[];
}

function BlockCompareChart({ blocks }: CompareChartProps) {
  const categories = blocks.map((b) => b.blockName);
  const capacitySeries = blocks.map((b) => b.capacityTeu);
  const occupiedSeries = blocks.map((b) => b.occupiedTeu);

  const options: ApexOptions = {
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "bar",
      height: 220,
      toolbar: { show: false },
      stacked: false,
    },
    colors: ["#E4E7EC", "#465FFF"],
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: "45%",
        borderRadius: 5,
        borderRadiusApplication: "end",
      },
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories,
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { fontSize: "12px", colors: ["#6B7280"] },
        formatter: (v) => `${v} TEU`,
      },
    },
    legend: {
      show: true,
      position: "top",
      horizontalAlign: "right",
      fontFamily: "Outfit",
      fontSize: "12px",
    },
    grid: { yaxis: { lines: { show: true } }, xaxis: { lines: { show: false } } },
    tooltip: {
      y: { formatter: (v) => `${v.toLocaleString()} TEU` },
    },
  };

  const series = [
    { name: "Capacity", data: capacitySeries },
    { name: "Đang sử dụng", data: occupiedSeries },
  ];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-5 pt-5 pb-2 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="mb-1">
        <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
          So sánh các Block
        </h3>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
          Capacity vs TEU đang được sử dụng
        </p>
      </div>
      <ReactApexChart options={options} series={series} type="bar" height={220} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

export default function BlockOccupancyDashboard() {
  const [yards, setYards] = useState<YardInterface.Yard[]>([]);
  const [selectedYardId, setSelectedYardId] = useState<number | null>(null);
  const [blocks, setBlocks] = useState<BlockOccupancyInterface.BlockOccupancy[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingYards, setLoadingYards] = useState(true);

  // Load danh sách yards
  useEffect(() => {
    const fetchYards = async () => {
      setLoadingYards(true);
      try {
        const res = await YardApi.getYards({ status: "Active" });
        if (res.data?.data) {
          const yardList: YardInterface.Yard[] = res.data.data;
          setYards(yardList);
          if (yardList.length > 0) {
            setSelectedYardId(yardList[0].yardId);
          }
        }
      } catch (err) {
        console.error("Failed to fetch yards:", err);
      } finally {
        setLoadingYards(false);
      }
    };
    fetchYards();
  }, []);

  // Load block occupancy khi yard thay đổi
  const fetchOccupancy = useCallback(async (yardId: number) => {
    setLoading(true);
    try {
      const res = await BlockApi.getBlockStatistic(yardId);
      if (res.data) {
        setBlocks(Array.isArray(res.data) ? res.data : []);
      }
    } catch (err) {
      console.error("Failed to fetch occupancy:", err);
      setBlocks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedYardId !== null) {
      fetchOccupancy(selectedYardId);
    }
  }, [selectedYardId, fetchOccupancy]);

  const selectedYard = yards.find((y) => y.yardId === selectedYardId);

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
            Thống kê lấp đầy bãi
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Tỷ lệ lấp đầy tính theo TEU (Twenty-foot Equivalent Unit)
          </p>
        </div>

        {/* Yard selector */}
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
            Chọn bãi:
          </label>
          {loadingYards ? (
            <div className="h-9 w-40 rounded-lg bg-gray-100 dark:bg-gray-800 animate-pulse" />
          ) : (
            <select
              className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white/80"
              value={selectedYardId ?? ""}
              onChange={(e) => setSelectedYardId(Number(e.target.value))}
            >
              {yards.map((y) => (
                <option key={y.yardId} value={y.yardId}>
                  {y.yardName}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => selectedYardId && fetchOccupancy(selectedYardId)}
            disabled={loading}
            className="h-9 px-3 rounded-lg border border-gray-200 bg-white text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white/70 transition-colors"
            title="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* ── Loading skeleton ── */}
      {loading && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03] h-24 animate-pulse"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] h-72 animate-pulse"
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Empty state ── */}
      {!loading && blocks.length === 0 && selectedYardId !== null && (
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] flex flex-col items-center justify-center py-20 gap-3">
          <Inbox className="w-12 h-12 text-gray-400 dark:text-gray-500" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            Không có block nào trong{" "}
            <span className="font-medium text-gray-700 dark:text-white/80">
              {selectedYard?.yardName}
            </span>
          </p>
        </div>
      )}

      {/* ── Content ── */}
      {!loading && blocks.length > 0 && (
        <>
          {/* Summary metrics */}
          <OccupancySummary blocks={blocks} />

          {/* Compare chart + Block grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            {/* Bar chart — takes 1 col on xl */}
            <div className="xl:col-span-1">
              <BlockCompareChart blocks={blocks} />
            </div>

            {/* Block cards — takes 2 cols on xl */}
            <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {blocks.map((block) => (
                <BlockOccupancyCard key={block.blockId} block={block} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
