"use client";

import React from "react";
import { Truck, User, IdCard, CarFront, CheckCircle2, AlertCircle, Loader2, ChevronRight, Package } from "lucide-react";
import { useAuthorize } from "@/hooks/useAuthorize";
import { AuthorizeFormData } from "@/types/authorize";
import { LoadingSpinner } from "@/context/LoadingContext";

interface FieldProps {
    label: string;
    id: keyof AuthorizeFormData;
    value: string;
    onChange: (v: string) => void;
    placeholder: string;
    error?: string;
    icon: React.ReactNode;
    type?: string;
}

const Field = ({
    label, id, value, onChange, placeholder, error, icon, type = "text"
}: FieldProps) => (
    <div className="space-y-1.5">
        <label htmlFor={id} className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
            {icon} {label}
        </label>
        <input
            id={id}
            type={type}
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder={placeholder}
            className={`w-full px-4 py-3 rounded-xl border text-sm bg-white dark:bg-gray-900 dark:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${error ? "border-red-400 dark:border-red-500" : "border-gray-200 dark:border-gray-700"}`}
        />
        {error && <p className="text-xs text-red-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{error}</p>}
    </div>
);

export default function AuthorizeView() {
    const {
        step,
        jobInfo,
        errorMsg,
        submitting,
        form,
        errors,
        updateForm,
        handleSubmit,
        goToForm,
    } = useAuthorize();

    // ── LOADING ──
    if (step === "loading") return (
        <LoadingSpinner message="Đang xác thực link ủy quyền..." />
    );

    // ── ERROR ──
    if (step === "error") return (
        <div className="max-w-lg mx-auto my-16 px-4">
            <div className="bg-white dark:bg-gray-900 border border-red-200 dark:border-red-800 rounded-2xl p-8 text-center shadow-lg space-y-4">
                <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/20 text-red-500 flex items-center justify-center mx-auto">
                    <AlertCircle className="w-7 h-7" />
                </div>
                <h2 className="text-lg font-bold text-gray-800 dark:text-white">Link không hợp lệ</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{errorMsg}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 pt-2">
                    Vui lòng liên hệ khách hàng/công ty vận tải để nhận link mới.
                </p>
            </div>
        </div>
    );

    // ── SUCCESS ──
    if (step === "success") return (
        <div className="max-w-lg mx-auto my-16 px-4">
            <div className="bg-white dark:bg-gray-900 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-8 text-center shadow-lg space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-black text-gray-800 dark:text-white">Khai báo thành công!</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                    Thông tin của bạn đã được ghi nhận vào hệ thống cảng. Vui lòng xuất trình
                    <strong className="text-gray-700 dark:text-gray-300"> CCCD và biển số xe </strong>
                    hoặc quét mã QR bên dưới khi đến cổng để được xác nhận vào bãi.
                </p>

                {/* QR Code & Plaintext Ticket */}
                {jobInfo?.verificationCode && (
                    <div className="my-6 p-6 rounded-2xl bg-gray-50 dark:bg-white/[0.02] border border-gray-100 dark:border-gray-800 space-y-4">
                        <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Mã Check-in của bạn</p>
                        
                        {/* QR Code via Free dynamic QR Server API */}
                        <div className="relative w-48 h-48 mx-auto bg-white p-2 rounded-xl shadow-md border border-gray-100 flex items-center justify-center">
                            <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(jobInfo.verificationCode)}`}
                                alt="Mã QR Check-in"
                                className="w-44 h-44 object-contain"
                            />
                        </div>

                        {/* Plaintext Verification Code */}
                        <div className="inline-block px-4 py-2 bg-brand-50 dark:bg-brand-950/20 border border-brand-100 dark:border-brand-900/30 rounded-xl">
                            <span className="font-mono text-lg font-black text-brand-600 dark:text-brand-400 tracking-wider">
                                {jobInfo.verificationCode}
                            </span>
                        </div>
                        
                        <p className="text-[10px] text-gray-400 dark:text-gray-500 leading-normal">
                            *Chụp màn hình mã QR này hoặc lưu tin nhắn Zalo để quét nhanh tại cổng bảo vệ cảng.
                        </p>
                    </div>
                )}

                <div className="mt-4 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 text-left space-y-1.5">
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest">Thông tin đã khai báo</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300"><span className="font-semibold">Họ tên:</span> {form.fullName}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300"><span className="font-semibold">Biển số xe:</span> {form.licensePlate.toUpperCase()}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300"><span className="font-semibold">CCCD:</span> {form.idNumber}</p>
                </div>
                <button
                    type="button"
                    onClick={goToForm}
                    className="w-full mt-4 flex items-center justify-center gap-2 px-6 py-3 border-2 border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/20 text-brand-600 dark:text-brand-400 rounded-xl font-bold text-sm transition-all shadow-md active:scale-95"
                >
                    Cập nhật lại thông tin
                </button>
            </div>
        </div>
    );

    // ── FORM ──
    const jobTypeLabel: Record<string, string> = {
        GATEOUT: "Xuất bãi",
        GATEIN: "Nhập bãi",
        REPOSITION: "Tái định vị",
    };

    return (
        <div className="max-w-2xl mx-auto my-10 px-4 space-y-6">
            {/* Header info card */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-xl">
                <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                        <Truck className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold tracking-widest uppercase bg-white/20 px-2.5 py-1 rounded-full">
                        Yêu cầu khai báo
                    </span>
                </div>
                <h1 className="text-xl font-black mb-1 leading-tight">Khai báo Thông tin Tài xế</h1>
                <p className="text-blue-100 text-xs leading-relaxed">
                    Được uỷ quyền bởi <strong className="text-white">{jobInfo?.companyName ?? "Khách hàng"}</strong> để vận chuyển container tại {jobInfo?.yardName}.
                </p>

                <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-3 gap-3 text-center">
                    <div>
                        <p className="text-[10px] text-blue-200 uppercase tracking-widest">Container</p>
                        <p className="font-black text-base mt-0.5">{jobInfo?.isoCode}</p>
                    </div>
                    <div>
                        <p className="text-[10px] text-blue-200 uppercase tracking-widest">Size</p>
                        <p className="font-black text-base mt-0.5">{jobInfo?.container?.sizeType ?? "—"}</p>
                    </div>
                    <div>
                        <p className="text-[10px] text-blue-200 uppercase tracking-widest">Loại lệnh</p>
                        <p className="font-black text-base mt-0.5">{jobTypeLabel[jobInfo?.jobType ?? ""] ?? jobInfo?.jobType}</p>
                    </div>
                </div>
            </div>

            {/* Notice */}
            <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                <Package className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                    Vui lòng điền <strong>đầy đủ và chính xác</strong> thông tin bên dưới.
                    Thông tin này sẽ được đối chiếu tại cổng bảo vệ khi phương tiện vào bãi.
                    Bạn có thể cập nhật thông tin khai báo <strong>nhiều lần</strong> trước khi xe làm thủ tục vào cổng.
                </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5">
                <h2 className="text-sm font-black text-gray-700 dark:text-white uppercase tracking-widest flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
                    <User className="w-4 h-4 text-blue-500" />
                    Thông tin tài xế
                </h2>

                <Field id="fullName" label="Họ và tên" value={form.fullName}
                    onChange={v => updateForm("fullName", v)}
                    placeholder="Nguyễn Văn A" error={errors.fullName}
                    icon={<User className="w-3 h-3" />} />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field id="phone" label="Số điện thoại" value={form.phone}
                        onChange={v => updateForm("phone", v)}
                        placeholder="0901234567" error={errors.phone}
                        icon={<ChevronRight className="w-3 h-3" />} type="tel" />

                    <Field id="idNumber" label="CCCD / GPLX" value={form.idNumber}
                        onChange={v => updateForm("idNumber", v)}
                        placeholder="012345678901" error={errors.idNumber}
                        icon={<IdCard className="w-3 h-3" />} />
                </div>

                <h2 className="text-sm font-black text-gray-700 dark:text-white uppercase tracking-widest flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3 pt-2">
                    <Truck className="w-4 h-4 text-blue-500" />
                    Thông tin phương tiện
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field id="licensePlate" label="Biển số xe" value={form.licensePlate}
                        onChange={v => updateForm("licensePlate", v)}
                        placeholder="51C-123.45" error={errors.licensePlate}
                        icon={<CarFront className="w-3 h-3" />} />

                    <div className="space-y-1.5">
                        <label htmlFor="vehicleType" className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Truck className="w-3 h-3" /> Loại xe
                        </label>
                        <select
                            id="vehicleType"
                            value={form.vehicleType}
                            onChange={e => updateForm("vehicleType", e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-colors"
                        >
                            <option>Xe đầu kéo</option>
                            <option>Xe tải thùng</option>
                            <option>Xe container 20ft</option>
                            <option>Xe container 40ft</option>
                            <option>Xe chuyên dụng</option>
                        </select>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={submitting}
                    id="btn-authorize-submit"
                    className="w-full mt-2 flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-bold text-sm transition-all shadow-md hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed"
                >
                    {submitting ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Đang xử lý...</>
                    ) : (
                        <><CheckCircle2 className="w-4 h-4" /> Xác nhận khai báo thông tin</>
                    )}
                </button>
            </form>
        </div>
    );
}
