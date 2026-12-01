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
import JobProgressModal from "./JobProgressModal";
import Pagination from "@/components/tables/Pagination";
import constants from "@/constants";
import { useSearch } from "@/context/SearchContext";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";
import { RadioButtonCheckedIcon, RadioButtonUncheckedIcon } from "@/icons";
import { Inbox } from "lucide-react";

const JOB_STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "IN_PROGRESS", label: "Đang thực hiện" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã huỷ" },
  { value: "GATE_CHECKED", label: "Đã check-in" },
  { value: "YARD_CHECKED", label: "Đã gắp lên xe" },
  { value: "PICKED_UP", label: "Đã lấy hàng" },

];

const JOB_TYPE_OPTIONS = [
  { value: "GATEIN", label: "Nhập bãi" },
  { value: "GATEOUT", label: "Xuất bãi" },
  { value: "REPOSITION", label: "Di chuyển" },
];

const STATUS_COLOR: Record<string, { text: string; bg: string }> = {
  PENDING: { text: "#D97706", bg: "#FEF3C7" },
  IN_PROGRESS: { text: "#2563EB", bg: "#DBEAFE" },
  GATE_CHECKED: { text: "#0369A1", bg: "#E0F2FE" },
  YARD_CHECKED: { text: "#7C3AED", bg: "#F5F3FF" },
  PICKED_UP: { text: "#4e5602ff", bg: "#b8d129ff" },
  COMPLETED: { text: "#059669", bg: "#D1FAE5" },
  CANCELLED: { text: "#DC2626", bg: "#FEE2E2" },
};


export default function JobOrderManager() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { searchQuery, setIsVisible, setPlaceholder, setSearchQuery } = useSearch();

  const [showCreate, setShowCreate] = useState(false);
  const [editingJob, setEditingJob] = useState<JobOrderInterface.JobOrder | null>(null);
  const [progressJob, setProgressJob] = useState<JobOrderInterface.JobOrder | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [prefillIsoCode, setPrefillIsoCode] = useState<string | undefined>(undefined);
  const [prefillJobType, setPrefillJobType] = useState<string | undefined>(undefined);

  const [localStatus, setLocalStatus] = useState(searchParams.get("status") ?? "");
  const [optIndex, setOptIndex] = useState(0);

  const option = (
    <>
      {JOB_STATUS_OPTIONS.map((o, index) => (
        <DropdownItem
          key={o.value}
          className="!text-gray-500 dark:!text-gray-400 flex gap-2 items-center !pl-2 text-lg rounded-md"
          onClick={() => {
            setOptIndex(index);
            setLocalStatus(o.value);
            setPage(1);
          }}
        >
          {optIndex === index ? (
            <RadioButtonCheckedIcon className="fill-gray-800 dark:fill-white/90 w-4 h-4" />
          ) : (
            <RadioButtonUncheckedIcon className="fill-gray-800 dark:fill-white/90 w-4 h-4" />
          )}
          {o.label}
        </DropdownItem>
      ))}
    </>
  );

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(constants.limit);

  const { data: responseData, isLoading: loading, mutate: mutateJobs } = useJobOrders({
    status: localStatus || undefined,
    keyword: searchQuery || undefined,
    page: page,
    limit: limit
  });
  const jobs = responseData?.data ?? [];

  const { data: contractData } = useContracts({ page: 1 });
  const contracts = contractData?.data ?? [];

  const { data: driversData } = useUsers({ status: "Active", roleId: 4 });
  const drivers = driversData?.data ?? [];

  const { data: vehiclesData } = useVehicles({ status: "Active" });
  const vehicles = vehiclesData?.data ?? [];

  const { data: yardsData } = useYards({ status: "Active" });
  const yards = yardsData?.data ?? [];

  const { data: cargoTypesData } = useCargoTypes({ page: 1 });
  const cargoTypes = cargoTypesData?.data ?? [];

  // Register with Global Search Header
  useEffect(() => {
    setIsVisible(true);
    setPlaceholder("Tìm kiếm lệnh điều xe theo mã container...");

    const isoParam = searchParams.get("iso");
    if (isoParam) {
      setSearchQuery(isoParam);
    }

    return () => {
      setIsVisible(false);
      setSearchQuery("");
    };
  }, []);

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
  }, [localStatus, searchQuery]);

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
    <>
      <PageBreadcrumb pageTitle="Lệnh điều xe" />
      <div className="space-y-6">
        <ComponentCard
          title="Danh sách lệnh"
          createButton
          onCreateButtonClick={() => setShowCreate(true)}
          optionButton
          options={option}
        >
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
            {loading ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-12 animate-pulse bg-gray-100 dark:bg-gray-800 rounded-lg" />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <Inbox className="w-12 h-12 text-gray-300 dark:text-gray-600 stroke-[1.5]" />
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
                                {job.status === "GATE_CHECKED" 
                                  ? (job.jobType === "GATEOUT" ? "Đã checkout cổng" : "Đã check-in")
                                  : (JOB_STATUS_OPTIONS.find(o => o.value === job.status)?.label ?? job.status)}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs text-gray-400 dark:text-gray-500">
                              {job.completedAt
                                ? new Date(job.completedAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })
                                : "—"}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => setProgressJob(job)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors"
                                >
                                  Xem tiến độ
                                </button>
                                {job.status !== "COMPLETED" && job.status !== "CANCELLED" ? (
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
        </ComponentCard>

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

        {progressJob && (
          <JobProgressModal
            job={progressJob}
            onClose={() => setProgressJob(null)}
          />
        )}
      </div>
    </>
  );
}
