"use client";

import React from "react";
import { JobOrderInterface } from "@/types";
import constants from "@/constants";

interface JobProgressModalProps {
  job: JobOrderInterface.JobOrder;
  onClose: () => void;
}

export default function JobProgressModal({ job, onClose }: JobProgressModalProps) {
  const getSteps = () => {
    switch (job.jobType) {
      case "GATEIN":
        return [
          { status: "PENDING", doneLabel: "Đã khởi tạo lệnh", activeLabel: "Đang chờ tài xế nhận lệnh", todoLabel: "Chờ nhận lệnh" },
          { status: "IN_PROGRESS", doneLabel: "Tài xế đã nhận lệnh", activeLabel: "Tài xế đang di chuyển tới cảng", todoLabel: "Tài xế di chuyển tới cảng" },
          { status: "PICKED_UP", doneLabel: "Đã lấy container lên xe", activeLabel: "Đang lấy container lên xe", todoLabel: "Lấy container lên xe" },
          { status: "GATE_CHECKED", doneLabel: "Đã check-in cổng nhập bãi", activeLabel: "Đang vận chuyển về cổng cảng", todoLabel: "Vận chuyển về cổng cảng" },
          { status: "COMPLETED", doneLabel: "Đã hạ container vào vị trí bãi", activeLabel: "Đang cẩu container hạ bãi", todoLabel: "Hạ container vào vị trí bãi" },
        ];
      case "GATEOUT":
        if (job.driver?.isInternal === true) {
          return [
            { status: "PENDING", doneLabel: "Đã khởi tạo lệnh", activeLabel: "Đang chờ tài xế nhận lệnh", todoLabel: "Chờ nhận lệnh" },
            { status: "IN_PROGRESS", doneLabel: "Tài xế đã vào bãi", activeLabel: "Tài xế đang di chuyển vào bãi", todoLabel: "Tài xế di chuyển vào bãi" },
            { status: "PICKED_UP", doneLabel: "Đã gắp container lên xe", activeLabel: "Đang gắp container lên xe", todoLabel: "Gắp container lên xe" },
            { status: "GATE_CHECKED", doneLabel: "Đã thông quan qua cổng xuất bãi", activeLabel: "Đang vận chuyển ra cổng xuất bãi", todoLabel: "Kiểm tra tại cổng xuất bãi" },
            { status: "COMPLETED", doneLabel: "Đã giao hàng hoàn tất", activeLabel: "Đang di chuyển tới đích và bàn giao", todoLabel: "Vận chuyển tới đích và bàn giao" },
          ];
        }
        return [
          { status: "PENDING", doneLabel: "Đã khởi tạo lệnh", activeLabel: "Đang chờ tài xế nhận lệnh", todoLabel: "Chờ nhận lệnh" },
          { status: "IN_PROGRESS", doneLabel: "Tài xế đã vào bãi", activeLabel: "Tài xế đang di chuyển vào bãi", todoLabel: "Tài xế di chuyển vào bãi" },
          { status: "PICKED_UP", doneLabel: "Đã gắp container lên xe", activeLabel: "Đang gắp container lên xe", todoLabel: "Gắp container lên xe" },
          { status: "COMPLETED", doneLabel: "Đã thông quan qua cổng xuất bãi", activeLabel: "Đang vận chuyển ra cổng xuất bãi", todoLabel: "Kiểm tra tại cổng xuất bãi" },
        ];
      case "REPOSITION":
        return [
          { status: "PENDING", doneLabel: "Đã khởi tạo lệnh", activeLabel: "Đang chờ tài xế nhận lệnh", todoLabel: "Chờ nhận lệnh" },
          { status: "IN_PROGRESS", doneLabel: "Tài xế đã nhận lệnh di chuyển", activeLabel: "Tài xế đang di chuyển container", todoLabel: "Tài xế di chuyển container" },
          { status: "COMPLETED", doneLabel: "Đã hạ container xuống vị trí mới", activeLabel: "Đang hạ container xuống vị trí mới", todoLabel: "Hạ container xuống vị trí mới" },
        ];
      default:
        return [
          { status: "PENDING", doneLabel: "Đã khởi tạo lệnh", activeLabel: "Đang chờ xử lý", todoLabel: "Chờ xử lý" },
          { status: "IN_PROGRESS", doneLabel: "Đã thực hiện", activeLabel: "Đang thực hiện", todoLabel: "Thực hiện" },
          { status: "COMPLETED", doneLabel: "Đã hoàn thành", activeLabel: "Đang hoàn thành", todoLabel: "Hoàn thành" },
        ];
    }
  };

  const steps = getSteps();
  const progressMap = new Map(
    job.jobProgresses?.map((p) => [p.status, p]) || []
  );

  const isJobTerminal = job.status === "COMPLETED" || job.status === "CANCELLED";
  const activeStepIndex = isJobTerminal
    ? -1
    : steps.findIndex((s) => !progressMap.has(s.status));

  const formatDateTime = (dateStr: string | Date) => {
    return new Date(dateStr).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDeadline = (dateStr?: string) => {
    if (!dateStr) return null;
    return new Date(dateStr).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  let positionText = "";
  if (job.occupiedPos) {
    try {
      const pos = JSON.parse(job.occupiedPos);
      positionText = `Bay ${pos.bay} • Row ${pos.row} • Tier ${pos.tier}`;
    } catch {
      positionText = job.occupiedPos;
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-lg bg-white rounded-3xl dark:bg-gray-950 border border-gray-100 dark:border-gray-900 shadow-2xl transition-all scale-up overflow-hidden">

        <div className="p-6 border-b border-gray-50 dark:border-gray-900">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <h3 className="text-xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                {job.container?.isoCode ?? "—"}
              </h3>
              <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
                <span>Container</span>
                <span>•</span>
                <span className="font-mono bg-gray-50 dark:bg-gray-900 px-1.5 py-0.5 rounded border border-gray-100 dark:border-gray-800">
                  {job.container?.sizeType ?? "20G1"}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              {job.status === "COMPLETED" ? (
                <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
                  Hoàn thành
                </span>
              ) : job.status === "CANCELLED" ? (
                <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/30">
                  Đã huỷ
                </span>
              ) : (
                <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30 animate-pulse">
                  Đang thực hiện
                </span>
              )}

              {job.storageDeadline && (
                <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                  Hạn lưu bãi: <span className="font-semibold text-gray-800 dark:text-gray-200">{formatDeadline(job.storageDeadline)}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 max-h-[420px] overflow-y-auto space-y-6">
          <div className="relative pl-9 space-y-7">

            {steps.map((step, idx) => {
              const progress = progressMap.get(step.status);
              const isCompleted = !!progress;
              const isActive = idx === activeStepIndex;
              const isLast = idx === steps.length - 1;

              const nextStep = !isLast ? steps[idx + 1] : null;
              const isLineCompleted = isCompleted && nextStep && progressMap.has(nextStep.status);

              return (
                <div key={step.status} className="relative group">
                  {!isLast && (
                    <div
                      className={`absolute left-[-22px] top-[24px] bottom-[-28px] w-[2px] transition-colors ${isLineCompleted
                        ? "bg-blue-500 dark:bg-blue-400"
                        : "border-l-2 border-dashed border-gray-100 dark:border-gray-900"
                        }`}
                    />
                  )}

                  <div className="absolute -left-9 top-0.5 flex items-center justify-center">
                    {isCompleted ? (
                      <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500 text-white shadow-sm ring-4 ring-emerald-500/10">
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={3.5}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </div>
                    ) : isActive ? (
                      <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-blue-600 text-white shadow-md ring-4 ring-blue-500/20">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                        </span>
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-lg border-2 border-gray-100 dark:border-gray-900 bg-white dark:bg-gray-950 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-gray-200 dark:bg-gray-800" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-4">
                      <span
                        className={`text-sm font-semibold transition-colors ${isCompleted
                          ? "text-gray-800 dark:text-gray-200"
                          : isActive
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-gray-400 dark:text-gray-600"
                          }`}
                      >
                        {isCompleted ? step.doneLabel : isActive ? step.activeLabel : step.todoLabel}
                      </span>

                      {isCompleted && progress?.completedAt && (
                        <span className="text-[10px] text-gray-400 dark:text-gray-500 shrink-0 font-medium font-mono">
                          {formatDateTime(progress.completedAt)}
                        </span>
                      )}
                    </div>

                    {isActive && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-blue-500 uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                        Đang thực hiện
                      </span>
                    )}

                    {isCompleted && step.status === "PENDING" && job.driver && (
                      <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100/30 text-[11px] font-semibold text-blue-600 dark:text-blue-400 shadow-sm">
                        <svg
                          className="w-3.5 h-3.5 shrink-0"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0"
                          />
                        </svg>
                        <span>Lái xe: {job.driver.fullName} • {job.vehicle?.licensePlate ?? "Chưa gán xe"}</span>
                      </div>
                    )}

                    {isCompleted && step.status === "GATE_CHECKED" && job.jobType === "GATEIN" && positionText && (
                      <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100/30 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shadow-sm">
                        <svg
                          className="w-3.5 h-3.5 shrink-0"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                        <span>Vị trí bãi: {job.block?.blockName ?? "Chưa chỉ định Block"} • {positionText}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {progressMap.has("CANCELLED") && (
              <div className="relative group">
                <div className="absolute -left-9 top-0.5 flex items-center justify-center">
                  <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-red-500 text-white shadow-sm ring-4 ring-red-500/10">
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                      Lệnh đã bị huỷ (CANCELLED)
                    </span>
                  </div>
                  {progressMap.get("CANCELLED")?.completedAt && (
                    <span className="text-[10px] font-mono text-gray-400 dark:text-gray-500 shrink-0 mt-0.5">
                      {formatDateTime(progressMap.get("CANCELLED")!.completedAt)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {job.status === "COMPLETED" && job.ePodUrl && (
            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-900 space-y-2">
              <span className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider block">
                Chữ ký xác nhận của tài xế
              </span>
              <div className="bg-gray-50 dark:bg-gray-900/55 border border-gray-100 dark:border-gray-900 rounded-2xl p-4 flex items-center justify-center h-28 overflow-hidden">
                <img
                  src={`${constants.url.api.core.production}/file/download?path=${encodeURIComponent(job.ePodUrl)}`}
                  alt="Chữ ký tài xế"
                  className="max-h-full max-w-full object-contain dark:invert"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 p-5 bg-gray-50 dark:bg-white/[0.01] border-t border-gray-50 dark:border-gray-900">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white border border-gray-100 dark:border-gray-900 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
