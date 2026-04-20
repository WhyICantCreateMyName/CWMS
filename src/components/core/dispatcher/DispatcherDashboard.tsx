"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import { JobOrderApi } from "@/services";
import { JobOrderInterface } from "@/types";
import Link from "next/link";
import { useJobOrders } from "@/hooks/useJobOrders";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

// ─── Helpers ────────────────────────────────────────────────────────────────

const JOB_STATUSES = ["Pending", "InProgress", "Completed", "Cancelled"] as const;
type JobStatus = (typeof JOB_STATUSES)[number];

const STATUS_CONFIG: Record<JobStatus, { label: string; color: string; bg: string; icon: string }> = {
  Pending:    { label: "Chờ xử lý",     color: "#F59E0B", bg: "#FEF3C7", icon: "⏳" },
  InProgress: { label: "Đang thực hiện", color: "#465FFF", bg: "#EEF2FF", icon: "🚛" },
  Completed:  { label: "Hoàn thành",    color: "#10B981", bg: "#D1FAE5", icon: "✅" },
  Cancelled:  { label: "Đã huỷ",        color: "#EF4444", bg: "#FEE2E2", icon: "❌" },
};

const JOB_TYPES: Record<string, string> = {
  "GateIn":  "🟢 Nhập bãi",
  "GateOut": "🔴 Xuất bãi",
  "Reposition": "🔄 Di chuyển",
};

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatCard({
  label, value, icon, color, bg, href,
}: {
  label: string; value: number; icon: string; color: string; bg: string; href?: string;
}) {
  const content = (
    <div
      className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] hover:shadow-md transition-shadow duration-200 flex items-center gap-4"
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
        style={{ backgroundColor: bg }}
      >
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
        <p className="text-2xl font-bold" style={{ color }}>{value.toLocaleString()}</p>
      </div>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

function JobOrderRow({ job }: { job: JobOrderInterface.JobOrder }) {
  const status = job.status as JobStatus;
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: "#6B7280", bg: "#F3F4F6", icon: "•" };

  return (
    <tr className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
      <td className="py-3 px-4 text-sm font-mono text-gray-700 dark:text-gray-300">
        {job.container?.isoCode ?? "—"}
      </td>
      <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
        {JOB_TYPES[job.jobType] ?? job.jobType}
      </td>
      <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
        {job.driver?.fullName ?? <span className="text-gray-300 dark:text-gray-600 italic">Chưa giao</span>}
      </td>
      <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
        {job.vehicle?.licensePlate ?? <span className="text-gray-300 dark:text-gray-600 italic">Chưa gán</span>}
      </td>
      <td className="py-3 px-4">
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
          style={{ color: cfg.color, backgroundColor: cfg.bg }}
        >
          {cfg.icon} {cfg.label}
        </span>
      </td>
      <td className="py-3 px-4 text-right">
        <Link
          href={`/dispatcher/job-order?id=${job.jobId}`}
          className="text-xs text-brand-500 hover:text-brand-600 font-medium"
        >
          Chi tiết →
        </Link>
      </td>
    </tr>
  );
}

// ─── Main Dashboard ──────────────────────────────────────────────────────────

export default function DispatcherDashboard() {
  const { data: jobsData, isLoading: loading, mutate } = useJobOrders({});
  
  const allJobs = jobsData?.data ?? [];
  const pendingJobs = allJobs.filter((j) => j.status === "Pending");
  
  const fetchData = useCallback(async () => {
    await mutate();
  }, [mutate]);

  // Count by status for all jobs fetched
  const countByStatus = JOB_STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = allJobs.filter((j) => j.status === s).length;
    return acc;
  }, {});

  // Donut chart config
  const donutOptions: ApexOptions = {
    chart: { fontFamily: "Outfit, sans-serif", type: "donut", height: 240 },
    labels: JOB_STATUSES.map((s) => STATUS_CONFIG[s].label),
    colors: JOB_STATUSES.map((s) => STATUS_CONFIG[s].color),
    legend: { position: "bottom", fontFamily: "Outfit", fontSize: "12px" },
    dataLabels: { enabled: false },
    plotOptions: {
      pie: {
        donut: {
          size: "65%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Tổng",
              fontSize: "14px",
              fontWeight: 600,
              color: "#6B7280",
              formatter: (w) => String(w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0)),
            },
          },
        },
      },
    },
    tooltip: { y: { formatter: (v) => `${v} lệnh` } },
  };
  const donutSeries = JOB_STATUSES.map((s) => countByStatus[s] ?? 0);

  // Recent pending jobs for the table
  const recentPending = pendingJobs.slice(0, 8);

  const now = new Date();
  const timeStr = now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
          Tổng quan điều phối
        </h2>
        <p className="text-sm text-gray-400 dark:text-gray-500">
          {dateStr} · {timeStr}
        </p>
      </div>

      {/* ── Stat cards ── */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] h-24 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {JOB_STATUSES.map((s) => {
            const cfg = STATUS_CONFIG[s];
            return (
              <StatCard
                key={s}
                label={cfg.label}
                value={countByStatus[s] ?? 0}
                icon={cfg.icon}
                color={cfg.color}
                bg={cfg.bg}
                href={`/dispatcher/job-order?status=${s}`}
              />
            );
          })}
        </div>
      )}

      {/* ── Charts + Pending table ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

        {/* Donut chart */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Phân bố trạng thái</h3>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Tổng số lệnh hiện tại</p>
          </div>
          {loading ? (
            <div className="h-60 animate-pulse bg-gray-100 dark:bg-gray-800 rounded-xl" />
          ) : (
            <ReactApexChart options={donutOptions} series={donutSeries} type="donut" height={240} />
          )}
        </div>

        {/* Pending jobs table */}
        <div className="xl:col-span-2 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
                Lệnh đang chờ xử lý
              </h3>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                {pendingJobs.length} lệnh chưa được giao
              </p>
            </div>
            <Link
              href="/dispatcher/job-order?status=Pending"
              className="text-xs font-medium text-brand-500 hover:text-brand-600"
            >
              Xem tất cả →
            </Link>
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse bg-gray-100 dark:bg-gray-800 rounded-lg" />
              ))}
            </div>
          ) : recentPending.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <span className="text-4xl">🎉</span>
              <p className="text-sm text-gray-500 dark:text-gray-400">Không có lệnh nào đang chờ</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800">
                    <th className="py-3 px-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Container</th>
                    <th className="py-3 px-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Loại</th>
                    <th className="py-3 px-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Lái xe</th>
                    <th className="py-3 px-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Phương tiện</th>
                    <th className="py-3 px-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Trạng thái</th>
                    <th className="py-3 px-4" />
                  </tr>
                </thead>
                <tbody>
                  {recentPending.map((job) => (
                    <JobOrderRow key={job.jobId} job={job} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Quick actions ── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <h3 className="text-base font-semibold text-gray-800 dark:text-white/90 mb-4">Thao tác nhanh</h3>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/dispatcher/job-order"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Tạo lệnh điều xe
          </Link>
          <Link
            href="/dispatcher/yard"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            🏗️ Xem bãi container
          </Link>
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            ♻️ Làm mới
          </button>
        </div>
      </div>

    </div>
  );
}
