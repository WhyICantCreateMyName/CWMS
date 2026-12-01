"use client";

import { useAuthContext } from "@/context/AuthContext";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import UserDropdown from "@/components/header/UserDropdown";
import Link from "next/link";
import React, { useState } from "react";
import { ChevronDown, Anchor, Truck, Layers, FileText, Menu, X, CreditCard, ShieldCheck } from "lucide-react";

export default function PortalHeader() {
    const { user, isLoading } = useAuthContext();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // Quản lý trạng thái mở dropdown trên PC
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

    const handleMouseEnter = (menu: string) => {
        setActiveDropdown(menu);
    };

    const handleMouseLeave = () => {
        setActiveDropdown(null);
    };

    const toggleDropdown = (menu: string) => {
        setActiveDropdown(activeDropdown === menu ? null : menu);
    };

    const servicesPort = [
        { name: "Nâng hạ Container (LoLo)", desc: "Khai báo nâng hạ giao nhận container tại bãi", href: "#" },
        { name: "Đóng rút hàng hóa (Stuffing)", desc: "Dịch vụ đóng hàng vào/rút hàng ra khỏi container", href: "#" },
        { name: "Lưu kho & bãi (Storage)", desc: "Dịch vụ lưu kho CFS, kho ngoại quan và bãi container", href: "#" },
        { name: "Giám sát container lạnh (Reefer)", desc: "Theo dõi nhiệt độ và cắm điện container lạnh 24/7", href: "#" },
    ];

    const servicesTransport = [
        { name: "Vận tải nội ngoại khu", desc: "Đặt xe vận chuyển vỏ container và hàng hóa đường bộ", href: "#" },
        { name: "Cấp đổi & Sửa vỏ (Depot)", desc: "Dịch vụ sửa chữa vỏ container và cấp vỏ rỗng đóng hàng", href: "#" },
        { name: "Vệ sinh container", desc: "Làm sạch container tiêu chuẩn hàng thực phẩm/hóa chất", href: "#" },
    ];

    const servicesDigital = [
        { name: "Tra cứu hóa đơn điện tử", desc: "Tra cứu và đối soát các khoản nợ phí cảng", href: "/invoices" },
        { name: "Đăng ký Gate Pass (E-slip)", desc: "Đăng ký biển số xe nhận mã QR qua cổng tự động", href: "#" },
    ];

    return (
        <header className="sticky top-0 z-50 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 shadow-theme-xs transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

                <div className="flex items-center gap-8">
                    <Link href="/" className="flex items-center gap-2 group">
                        <div className="w-10 h-10 rounded-xl bg-blue-600 dark:bg-blue-500 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20 group-hover:scale-105 transition-all">
                            <Anchor className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col">
                            <span className="font-extrabold text-sm sm:text-base tracking-wider text-gray-900 dark:text-white uppercase leading-none group-hover:text-blue-600 transition-colors">
                                Hải Phòng Port
                            </span>
                            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-widest mt-0.5">
                                Customer Portal
                            </span>
                        </div>
                    </Link>

                    <nav className="hidden lg:flex items-center gap-6">
                        <div
                            className="relative"
                            onMouseEnter={() => handleMouseEnter("port")}
                            onMouseLeave={handleMouseLeave}
                        >
                            <button className="flex items-center gap-1 py-5 px-1 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                                Dịch vụ Cảng biển <ChevronDown className="w-4 h-4" />
                            </button>
                            {activeDropdown === "port" && (
                                <div className="absolute left-0 mt-0 w-80 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-lg p-3 animate-fade-in">
                                    {servicesPort.map((s, idx) => (
                                        <Link key={idx} href={s.href} className="flex gap-3 p-2.5 rounded-xl hover:bg-blue-50/50 dark:hover:bg-white/5 transition-all group">
                                            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                                                <Anchor className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-bold text-gray-800 dark:text-white group-hover:text-blue-600 transition-colors">{s.name}</h4>
                                                <p className="text-[10px] text-gray-400 mt-0.5">{s.desc}</p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div
                            className="relative"
                            onMouseEnter={() => handleMouseEnter("transport")}
                            onMouseLeave={handleMouseLeave}
                        >
                            <button className="flex items-center gap-1 py-5 px-1 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                                Vận tải & Depot <ChevronDown className="w-4 h-4" />
                            </button>
                            {activeDropdown === "transport" && (
                                <div className="absolute left-0 mt-0 w-80 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-lg p-3 animate-fade-in">
                                    {servicesTransport.map((s, idx) => (
                                        <Link key={idx} href={s.href} className="flex gap-3 p-2.5 rounded-xl hover:bg-blue-50/50 dark:hover:bg-white/5 transition-all group">
                                            <div className="w-8 h-8 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 flex items-center justify-center shrink-0">
                                                <Truck className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-bold text-gray-800 dark:text-white group-hover:text-green-600 transition-colors">{s.name}</h4>
                                                <p className="text-[10px] text-gray-400 mt-0.5">{s.desc}</p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div
                            className="relative"
                            onMouseEnter={() => handleMouseEnter("digital")}
                            onMouseLeave={handleMouseLeave}
                        >
                            <button className="flex items-center gap-1 py-5 px-1 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                                Công cụ trực tuyến <ChevronDown className="w-4 h-4" />
                            </button>
                            {activeDropdown === "digital" && (
                                <div className="absolute left-0 mt-0 w-80 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-lg p-3 animate-fade-in">
                                    {servicesDigital.map((s, idx) => (
                                        <Link key={idx} href={s.href} className="flex gap-3 p-2.5 rounded-xl hover:bg-blue-50/50 dark:hover:bg-white/5 transition-all group">
                                            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                                {s.name.includes("hóa đơn") ? <FileText className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-bold text-gray-800 dark:text-white group-hover:text-amber-600 transition-colors">{s.name}</h4>
                                                <p className="text-[10px] text-gray-400 mt-0.5">{s.desc}</p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </nav>
                </div>

                <div className="flex items-center gap-3">
                    <ThemeToggleButton />

                    <div className="hidden sm:flex items-center gap-4">
                        {!isLoading && (
                            <>
                                {user && user.role?.roleName === "Customer" ? (
                                    <div className="border-l border-gray-100 dark:border-gray-800 pl-4 h-9 flex items-center">
                                        <UserDropdown />
                                    </div>
                                ) : (
                                    <Link
                                        href="/login"
                                        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-lg text-sm font-semibold shadow-sm hover:shadow active:scale-[0.98] transition-all"
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                                        </svg>
                                        Đăng nhập Portal
                                    </Link>
                                )}
                            </>
                        )}
                    </div>

                    <button
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5 rounded-lg lg:hidden"
                    >
                        {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {mobileMenuOpen && (
                <div className="lg:hidden border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 space-y-4 shadow-inner max-h-[calc(100vh-4rem)] overflow-y-auto">
                    <div>
                        <p className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-1.5 pl-2">Dịch vụ Cảng biển</p>
                        <div className="space-y-1">
                            {servicesPort.map((s, idx) => (
                                <Link
                                    key={idx}
                                    href={s.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="block p-2 rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
                                >
                                    {s.name}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div>
                        <p className="text-[10px] font-extrabold text-green-600 dark:text-green-400 uppercase tracking-widest mb-1.5 pl-2">Vận tải & Depot</p>
                        <div className="space-y-1">
                            {servicesTransport.map((s, idx) => (
                                <Link
                                    key={idx}
                                    href={s.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="block p-2 rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
                                >
                                    {s.name}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div>
                        <p className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 uppercase tracking-widest mb-1.5 pl-2">Công cụ số</p>
                        <div className="space-y-1">
                            {servicesDigital.map((s, idx) => (
                                <Link
                                    key={idx}
                                    href={s.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="block p-2 rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
                                >
                                    {s.name}
                                </Link>
                            ))}
                        </div>
                    </div>
                    <div className="pt-2 border-t border-gray-100 dark:border-gray-800 sm:hidden">
                        {user && user.role?.roleName === "Customer" ? (
                            <div className="flex items-center justify-between p-2">
                                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{user.fullName}</span>
                                <UserDropdown />
                            </div>
                        ) : (
                            <Link
                                href="/login"
                                onClick={() => setMobileMenuOpen(false)}
                                className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                            >
                                Đăng nhập Portal
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
