"use client";

import React, { useState, useEffect, useCallback } from "react";
import constants from "@/constants";

interface PendingJob {
  jobId: string;
  isoCode: string;
  jobType: "GATEIN" | "GATEOUT" | "REPOSITION";
  status: string;
  occupiedPos: string | null;
  isReefer: boolean;
  driverName: string | null;
  blockName: string | null;
  sizeType: string | null;
  createAt: string;
}

const API_BASE = constants.url.api.core.production;

export default function RtgSimulatorPage() {
  const [jobs, setJobs] = useState<PendingJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/rtg/pending`);
      if (res.ok) {
        const data = await res.json();
        setJobs(data);
      }
    } catch (err) {
      console.error("Fetch failed:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 5000);
    return () => clearInterval(interval);
  }, [fetchJobs]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleAction = async (jobId: string, action: "yard-confirm" | "place-confirm", label: string) => {
    setActionLoading(jobId);
    try {
      const res = await fetch(`${API_BASE}/rtg/${jobId}/${action}`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setToast({ msg: data.message || `${label} thành công!`, type: "ok" });
        fetchJobs();
      } else {
        setToast({ msg: data.message || "Có lỗi xảy ra", type: "err" });
      }
    } catch (err) {
      setToast({ msg: "Không thể kết nối API", type: "err" });
    } finally {
      setActionLoading(null);
    }
  };

  const getActionForJob = (job: PendingJob) => {
    if (job.jobType === "GATEOUT" && job.status === "IN_PROGRESS") {
      return { action: "yard-confirm" as const, label: "GẮP LÊN XE", color: "from-orange-500 to-amber-500", icon: "🏗️" };
    }
    if (job.jobType === "GATEIN" && job.status === "GATE_CHECKED") {
      return { action: "place-confirm" as const, label: "XẾP VÀO SLOT", color: "from-green-500 to-emerald-500", icon: "📦" };
    }
    if (job.jobType === "REPOSITION" && job.status === "IN_PROGRESS") {
      return { action: "place-confirm" as const, label: "HOÀN THÀNH DI CHUYỂN", color: "from-blue-500 to-indigo-500", icon: "🔄" };
    }
    return null;
  };

  const jobTypeLabel: Record<string, { text: string; bg: string }> = {
    GATEIN: { text: "NHẬP BÃI", bg: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" },
    GATEOUT: { text: "XUẤT BÃI", bg: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300" },
    REPOSITION: { text: "DI CHUYỂN", bg: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Header */}
      <div className="sticky top-0 z-10 backdrop-blur-xl bg-slate-900/80 border-b border-slate-700/50">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-2xl shadow-lg shadow-orange-500/20">
              🏗️
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight">RTG SIMULATOR</h1>
              <p className="text-xs text-slate-400 font-medium">Giả lập cần trục bãi container</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`w-2.5 h-2.5 rounded-full ${jobs.length > 0 ? 'bg-green-400 animate-pulse' : 'bg-slate-500'}`} />
            <span className="text-sm text-slate-400">{jobs.length} lệnh chờ</span>
            <button
              onClick={() => { setLoading(true); fetchJobs(); }}
              className="px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 rounded-xl text-sm font-medium transition-all border border-slate-600/30"
            >
              ↻ Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top">
          <div className={`px-6 py-3 rounded-2xl shadow-2xl font-bold text-sm ${toast.type === "ok"
              ? "bg-green-500 text-white shadow-green-500/30"
              : "bg-red-500 text-white shadow-red-500/30"
            }`}>
            {toast.type === "ok" ? "✓" : "✗"} {toast.msg}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <div className="w-12 h-12 border-4 border-slate-600 border-t-yellow-400 rounded-full animate-spin" />
            <p className="text-slate-400 text-sm">Đang tải danh sách lệnh...</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <div className="text-6xl">📭</div>
            <p className="text-slate-400 text-lg font-medium">Không có lệnh nào đang chờ xác nhận tại bãi</p>
            <p className="text-slate-500 text-sm">Trang tự động cập nhật mỗi 5 giây</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {jobs.map((job) => {
              const act = getActionForJob(job);
              const typeInfo = jobTypeLabel[job.jobType] || { text: job.jobType, bg: "bg-slate-600 text-white" };
              const isActing = actionLoading === job.jobId;

              return (
                <div
                  key={job.jobId}
                  className="bg-slate-800/60 backdrop-blur-sm border border-slate-700/50 rounded-3xl overflow-hidden hover:border-slate-600/50 transition-all"
                >
                  <div className="p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {/* Left: Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-3">
                          <span className="text-2xl font-black text-white tracking-tight">{job.isoCode}</span>
                          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${typeInfo.bg}`}>
                            {typeInfo.text}
                          </span>
                          {job.isReefer && (
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300">
                              ❄️ LẠNH
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                          <div>
                            <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">Tài xế</span>
                            <p className="text-slate-200 font-semibold truncate">{job.driverName || "—"}</p>
                          </div>
                          <div>
                            <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">Block</span>
                            <p className="text-slate-200 font-semibold">{job.blockName || "—"}</p>
                          </div>
                          <div>
                            <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">Vị trí</span>
                            <p className="text-slate-200 font-semibold font-mono">{job.occupiedPos || "Chưa gán"}</p>
                          </div>
                          <div>
                            <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">Kích cỡ</span>
                            <p className="text-slate-200 font-semibold">{job.sizeType || "—"}</p>
                          </div>
                        </div>
                      </div>

                      {/* Right: Action Button */}
                      {act && (
                        <button
                          onClick={() => handleAction(job.jobId, act.action, act.label)}
                          disabled={isActing}
                          className={`flex-shrink-0 px-8 py-5 bg-gradient-to-r ${act.color} rounded-2xl font-black text-white text-lg shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 min-w-[200px] text-center`}
                        >
                          {isActing ? (
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              <span>Đang xử lý...</span>
                            </div>
                          ) : (
                            <span>{act.icon} {act.label}</span>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-sm border-t border-slate-800 py-3 text-center">
        <p className="text-slate-500 text-xs">
          ⚠️ Trang mô phỏng — Không yêu cầu đăng nhập. Chỉ dùng cho mục đích demo/phát triển.
        </p>
      </div>
    </div>
  );
}
