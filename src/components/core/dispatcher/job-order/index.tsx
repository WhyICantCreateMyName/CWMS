"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { JobOrderInterface, VehicleInterface, UserInterface } from "@/types";
import { useJobOrders, useJobOrder } from "@/hooks/useJobOrders";
import { useContracts } from "@/hooks/useContract";
import { useUsers } from "@/hooks/useUser";
import { useVehicles } from "@/hooks/useVehicle";
import { useYards } from "@/hooks/useYard";
import { useCargoTypes } from "@/hooks/useCargoType";
import CreateJobModal from "./CreateJobOrderModal/CreateJobModal";
import Pagination from "@/components/tables/Pagination";
import constants from "@/constants";

const JOB_STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "IN_PROGRESS", label: "Đang thực hiện" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã huỷ" },
];

const JOB_TYPE_OPTIONS = [
  { value: "GATEIN", label: "Nhập bãi" },
  { value: "GATEOUT", label: "Xuất bãi" },
  { value: "REPOSITION", label: "Di chuyển" },
];

const STATUS_COLOR: Record<string, { text: string; bg: string }> = {
  PENDING: { text: "#F59E0B", bg: "#FEF9C3" },
  IN_PROGRESS: { text: "#465FFF", bg: "#EEF2FF" },
  COMPLETED: { text: "#10B981", bg: "#D1FAE5" },
  CANCELLED: { text: "#EF4444", bg: "#FEE2E2" },
};


export default function JobOrderManager() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [showCreate, setShowCreate] = useState(false);
  const [editingJob, setEditingJob] = useState<JobOrderInterface.JobOrder | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [prefillIsoCode, setPrefillIsoCode] = useState<string | undefined>(undefined);
  const [prefillJobType, setPrefillJobType] = useState<string | undefined>(undefined);

  const statusFilter = searchParams.get("status") ?? "";
  const [isoFilter, setIsoFilter] = useState(searchParams.get("iso") ?? "");
  const [localStatus, setLocalStatus] = useState(statusFilter);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(constants.limit);

  const { data: responseData, isLoading: loading, mutate: mutateJobs } = useJobOrders({
    status: localStatus || undefined,
    isoCode: isoFilter || undefined,
    page: page,
    limit: limit
  });
  const jobs = responseData?.data ?? [];

  const { data: contractData } = useContracts({ page: 1 });
  const contracts = contractData?.data ?? [];

  const { data: driversData } = useUsers({ status: "Active" });
  const drivers = (driversData?.data ?? []).filter(u => u.role?.roleName === "Driver");

  const { data: vehiclesData } = useVehicles({ status: "Active" });
  const vehicles = vehiclesData?.data ?? [];

  const { data: yardsData } = useYards({ status: "Active" });
  const yards = yardsData?.data ?? [];

  const { data: cargoTypesData } = useCargoTypes({ page: 1 });
  const cargoTypes = cargoTypesData?.data ?? [];



  // Auto-open create modal when navigated from yard map with ?create=GATEOUT&iso=XXXX
  useEffect(() => {
    const createParam = searchParams.get("create");
    const isoParam = searchParams.get("iso");
    if (createParam && isoParam) {
      setPrefillIsoCode(isoParam);
      setPrefillJobType(createParam);
      setShowCreate(true);
    }
  }, [searchParams]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [localStatus, isoFilter]);

  const { createJobOrder, updateJobOrder, deleteJobOrder } = useJobOrder();



  const handleEdit = (job: JobOrderInterface.JobOrder) => {
    setEditingJob(job);
  };

  const handleCancel = async (job: JobOrderInterface.JobOrder) => {
    if (!confirm(`Huỷ lệnh cho container ${job.container?.isoCode}?`)) return;
    setUpdatingId(job.jobId);
    try {
      await deleteJobOrder({ jobId: job.jobId });
      await mutateJobs();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">Lệnh điều xe</h2>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-0.5">Quản lý và theo dõi lệnh điều phối</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition-colors self-start"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Tạo lệnh mới
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-4">
        <input
          type="text"
          placeholder="🔍 Tìm theo mã container..."
          value={isoFilter}
          onChange={(e) => setIsoFilter(e.target.value)}
          className="h-9 flex-1 min-w-[200px] rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-3 text-sm text-gray-700 dark:text-white/80 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30"
          onKeyDown={(e) => e.key === "Enter" && mutateJobs()}
        />
        <select
          value={localStatus}
          onChange={(e) => setLocalStatus(e.target.value)}
          className="h-9 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-700 dark:text-white/80 outline-none focus:border-brand-500"
        >
          {JOB_STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <button
          onClick={() => mutateJobs()}
          className="h-9 px-4 rounded-lg bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition-colors"
        >
          Lọc
        </button>
        <button
          onClick={() => { setIsoFilter(""); setLocalStatus(""); setPage(1); }}
          className="h-9 px-4 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          Đặt lại
        </button>
      </div>

      {/* Table & Pagination Container */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse bg-gray-100 dark:bg-gray-800 rounded-lg" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <span className="text-5xl">📭</span>
            <p className="text-sm text-gray-500 dark:text-gray-400">Không tìm thấy lệnh nào</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-white/[0.02]">
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Container</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Loại lệnh</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Lái xe</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Phương tiện</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Trạng thái</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Hoàn thành</th>
                    <th className="py-3 px-4 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job) => {
                    const sc = STATUS_COLOR[job.status] ?? { text: "#6B7280", bg: "#F3F4F6" };
                    const isUpdating = updatingId === job.jobId;

                    return (
                      <tr key={job.jobId} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono text-sm font-medium text-gray-700 dark:text-gray-200">
                            {job.container?.isoCode ?? "—"}
                          </span>
                          {job.container?.sizeType && (
                            <span className="ml-2 text-xs text-gray-400">{job.container.sizeType}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                          {JOB_TYPE_OPTIONS.find(o => o.value === job.jobType)?.label ?? job.jobType}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                          {job.driver?.fullName ?? <span className="italic text-gray-300 dark:text-gray-600">Chưa giao</span>}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                          {job.vehicle ? (
                            <span>{job.vehicle.licensePlate}</span>
                          ) : (
                            <span className="italic text-gray-300 dark:text-gray-600">Chưa gán</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium"
                            style={{ color: sc.text, backgroundColor: sc.bg }}
                          >
                            {JOB_STATUS_OPTIONS.find(o => o.value === job.status)?.label ?? job.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-400 dark:text-gray-500">
                          {job.completedAt
                            ? new Date(job.completedAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })
                            : "—"}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            {job.status !== "COMPLETED" ? (
                              <>
                                <button
                                  onClick={() => handleEdit(job)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800 rounded-lg hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-colors"
                                >
                                  Sửa
                                </button>
                                <button
                                  onClick={() => handleCancel(job)}
                                  disabled={isUpdating}
                                  className="px-2.5 py-1.5 text-xs font-medium text-red-500 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-50 transition-colors"
                                >
                                  Huỷ
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => handleEdit(job)}
                                className="px-2.5 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/10 transition-colors"
                              >
                                Chi tiết
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination UI */}
            <div className="border-t border-gray-100 dark:border-gray-800 bg-gray-50/30 dark:bg-white/[0.01]">
              {responseData && responseData.total > 0 && (
                <Pagination
                  id="job-order"
                  currentPage={page}
                  totalItems={responseData.total}
                  limit={limit}
                  onPageChange={setPage}
                  onLimitChange={setLimit}
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* Create/Edit modal */}
      {(showCreate || editingJob) && (
        <CreateJobModal
          drivers={drivers}
          vehicles={vehicles}
          yards={yards}
          cargoTypes={cargoTypes}
          contracts={contracts}
          initialData={editingJob}
          prefillIsoCode={prefillIsoCode}
          prefillJobType={prefillJobType}
          onClose={() => { setShowCreate(false); setEditingJob(null); setPrefillIsoCode(undefined); setPrefillJobType(undefined); }}
          onSuccess={() => { setShowCreate(false); setEditingJob(null); setPrefillIsoCode(undefined); setPrefillJobType(undefined); mutateJobs(); }}
        />
      )}
    </div>
  );
}
