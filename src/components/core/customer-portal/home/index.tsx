"use client";

import { useAuthContext } from "@/context/AuthContext";
import Link from "next/link";
import React from "react";
import { Anchor, ShieldCheck, Activity, Award, Clock, ArrowRight, Layers, FileText, ChevronRight } from "lucide-react";

export default function PortalHomeView() {
    const { user, isLoading } = useAuthContext();

    return (
        <div className="bg-gray-50 dark:bg-gray-dark flex flex-col transition-colors duration-300">
            <section className="relative overflow-hidden py-16 lg:py-24 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 transition-colors duration-300">
                <div className="absolute inset-0 z-0 opacity-30 pointer-events-none">
                    <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-blue-400 blur-3xl"></div>
                    <div className="absolute top-10 right-10 w-80 h-80 rounded-full bg-emerald-400 blur-3xl"></div>
                </div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        <div className="lg:col-span-7 space-y-6 text-left">
                            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full text-xs font-bold uppercase tracking-widest animate-pulse">
                                <Activity className="w-3.5 h-3.5" />
                                Hải Phòng Port Digital Ecosystem
                            </div>

                            <h1 className="text-3xl sm:text-5xl font-black text-gray-900 dark:text-white leading-tight tracking-tight">
                                HỆ THỐNG DỊCH VỤ CẢNG <br />
                                <span className="text-blue-600 dark:text-blue-500">LOGISTICS THÔNG MINH</span>
                            </h1>

                            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 leading-relaxed max-w-xl">
                                Nền tảng số hóa hỗ trợ doanh nghiệp vận tải biển, đại lý hãng tàu và doanh nghiệp xuất nhập khẩu. Thực hiện thủ tục e-slip trực tuyến, quản lý và đối soát công nợ, thanh toán hóa đơn an toàn, tiện lợi.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-4 pt-2">
                                {user ? (
                                    <Link
                                        href="/invoices"
                                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md hover:shadow-lg active:scale-[0.98] transition-all"
                                    >
                                        <FileText className="w-4 h-4" />
                                        Tra cứu hóa đơn cần thanh toán
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>
                                ) : (
                                    <Link
                                        href="/login"
                                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md hover:shadow-lg active:scale-[0.98] transition-all"
                                    >
                                        <Anchor className="w-4 h-4" />
                                        Đăng nhập Cổng khách hàng
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>
                                )}
                                <a
                                    href="#features"
                                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl text-sm font-bold transition-all"
                                >
                                    Khám phá dịch vụ cảng
                                </a>
                            </div>
                        </div>
                        <div className="lg:col-span-5 relative">
                            <div className="p-8 bg-gradient-to-tr from-blue-600 to-indigo-700 rounded-3xl text-white shadow-xl space-y-6 relative overflow-hidden group">
                                <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none translate-x-1/4 translate-y-1/4">
                                    <Anchor className="w-80 h-80" />
                                </div>

                                <div className="flex justify-between items-start">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center">
                                        <ShieldCheck className="w-6 h-6 text-emerald-300" />
                                    </div>
                                    <span className="text-[10px] font-bold tracking-widest uppercase bg-emerald-500 text-white px-2 py-0.5 rounded-full">
                                        Active Secure
                                    </span>
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-xl font-bold tracking-wide">VNPay Group Payment</h3>
                                    <p className="text-xs text-blue-100 leading-relaxed">
                                        Đối soát tài chính tự động, cho phép quý khách gom nhiều hóa đơn cảng biển phát sinh và thanh toán 1 lần duy nhất qua VNPay IPS, giảm 80% thời gian xử lý kế toán.
                                    </p>
                                </div>

                                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-blue-100">
                                    <div className="flex items-center gap-2">
                                        <Clock className="w-3.5 h-3.5" />
                                        <span>Xử lý ngay lập tức 24/7</span>
                                    </div>
                                    <span className="font-bold underline group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                                        Tìm hiểu thêm <ChevronRight className="w-3.5 h-3.5" />
                                    </span>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </section>
            <section className="py-12 bg-gray-100/50 dark:bg-white/2 border-b border-gray-100 dark:border-gray-800 transition-colors duration-300">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">

                        <div className="p-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs">
                            <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">50M+ Tấn</p>
                            <p className="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest font-bold mt-1">Sản lượng hàng năm</p>
                        </div>

                        <div className="p-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs">
                            <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">24/7/365</p>
                            <p className="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest font-bold mt-1">Vận hành cảng liên tục</p>
                        </div>

                        <div className="p-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs">
                            <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">100+</p>
                            <p className="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest font-bold mt-1">Đối tác hãng tàu lớn</p>
                        </div>

                        <div className="p-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs">
                            <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">&lt;15 Phút</p>
                            <p className="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest font-bold mt-1">Thời gian qua cổng Gate</p>
                        </div>

                    </div>
                </div>
            </section>

            <section id="features" className="py-16 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                <div className="text-center space-y-3">
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 rounded-full text-[10px] font-extrabold uppercase tracking-widest">
                        Terminal Capabilities
                    </span>
                    <h2 className="text-2xl sm:text-4xl font-black text-gray-900 dark:text-white">
                        DỊCH VỤ CỐT LÕI CỦA CẢNG BIỂN
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-400 max-w-lg mx-auto leading-relaxed">
                        Hệ thống hạ tầng vững chắc tích hợp công nghệ quản trị bãi và xe đầu kéo tiên tiến, mang lại năng suất xếp dỡ tối đa.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-6 bg-white border border-gray-100 rounded-2xl hover:border-blue-500 dark:bg-gray-900 dark:border-gray-800 dark:hover:border-blue-500 shadow-theme-xs hover:shadow-theme-md transition-all group">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Anchor className="w-5 h-5" />
                        </div>
                        <h3 className="font-bold text-gray-800 dark:text-white mb-2">Xếp dỡ nâng hạ (LoLo)</h3>
                        <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                            Quy trình nâng hạ container nhanh chóng tại bãi bốc xếp. Tích hợp định vị tọa độ vị trí 3D block thông minh cho tài xế xe nâng RTG gắp dỡ chính xác.
                        </p>
                    </div>

                    <div className="p-6 bg-white border border-gray-100 rounded-2xl hover:border-blue-500 dark:bg-gray-900 dark:border-gray-800 dark:hover:border-blue-500 shadow-theme-xs hover:shadow-theme-md transition-all group">
                        <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Clock className="w-5 h-5" />
                        </div>
                        <h3 className="font-bold text-gray-800 dark:text-white mb-2">Giám sát container lạnh</h3>
                        <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                            Cung cấp nguồn điện lưới ổn định và giám sát nhiệt độ tự động qua cảm biến thông minh IoT, bảo quản hoàn hảo hàng đông lạnh thực phẩm xuất nhập khẩu.
                        </p>
                    </div>
                    <div className="p-6 bg-white border border-gray-100 rounded-2xl hover:border-blue-500 dark:bg-gray-900 dark:border-gray-800 dark:hover:border-blue-500 shadow-theme-xs hover:shadow-theme-md transition-all group">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Layers className="w-5 h-5" />
                        </div>
                        <h3 className="font-bold text-gray-800 dark:text-white mb-2">Kho CFS & Đóng rút hàng</h3>
                        <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                            Hệ thống nhà kho bãi rộng lớn, dịch vụ rút ruột container kiểm hóa, đóng ghép hàng lẻ CFS chuyên nghiệp dưới sự giám sát chặt chẽ của hải quan.
                        </p>
                    </div>
                </div>
            </section>

            <section className="py-16 bg-white dark:bg-gray-900 border-t border-b border-gray-100 dark:border-gray-800 transition-colors duration-300">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                    <div className="text-center space-y-3">
                        <span className="px-3 py-1 bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400 rounded-full text-[10px] font-extrabold uppercase tracking-widest">
                            Workflow
                        </span>
                        <h2 className="text-2xl sm:text-4xl font-black text-gray-900 dark:text-white">
                            3 BƯỚC HOÀN THÀNH THỦ TỤC CỔNG SỐ
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-400 max-w-lg mx-auto leading-relaxed">
                            Quý khách hàng không cần phải xếp hàng mua phiếu trực tiếp tại quầy thương vụ cảng. Mọi thao tác đều thực hiện trực tuyến.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
                        <div className="flex flex-col items-center text-center space-y-4 relative">
                            <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 flex items-center justify-center font-black text-lg">
                                1
                            </div>
                            <h4 className="font-bold text-sm text-gray-800 dark:text-white">Khai báo lệnh hạ bãi/nhận container</h4>
                            <p className="text-xs text-gray-400 leading-relaxed max-w-xs">
                                Nhập mã container, loại size và thông tin đội xe đầu kéo dự kiến hạ nhận vỏ.
                            </p>
                        </div>
                        <div className="flex flex-col items-center text-center space-y-4 relative">
                            <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 flex items-center justify-center font-black text-lg">
                                2
                            </div>
                            <h4 className="font-bold text-sm text-gray-800 dark:text-white">Thanh toán hóa đơn điện tử</h4>
                            <p className="text-xs text-gray-400 leading-relaxed max-w-xs">
                                Lựa chọn và thực hiện thanh toán gộp cho tất cả các container nhanh chóng qua VNPay.
                            </p>
                        </div>
                        <div className="flex flex-col items-center text-center space-y-4 relative">
                            <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 flex items-center justify-center font-black text-lg">
                                3
                            </div>
                            <h4 className="font-bold text-sm text-gray-800 dark:text-white">Nhận QR Code check-in tại cổng</h4>
                            <p className="text-xs text-gray-400 leading-relaxed max-w-xs">
                                Nhận mã Gate Pass e-slip qua Email, tài xế chỉ cần xuất trình mã QR check-in tại Gate để barier mở tự động.
                            </p>
                        </div>
                    </div>

                    <div className="text-center pt-4">
                        <Link
                            href="/invoices"
                            className="inline-flex items-center gap-2 px-6 py-3 border border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-xl text-xs font-bold transition-all"
                        >
                            Thử nghiệm ngay
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>

                </div>
            </section>

        </div>
    );
}
