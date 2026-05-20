"use client";

import React from "react";
import { Phone, Mail, MapPin, ShieldCheck, HelpCircle } from "lucide-react";

export default function PortalFooter() {
    return (
        <footer className="bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 text-gray-500 dark:text-gray-400 transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">

                    <div className="space-y-3">
                        <h3 className="font-extrabold text-sm text-gray-800 dark:text-white uppercase tracking-wider">Cảng Hải Phòng</h3>
                        <p className="text-xs leading-relaxed">
                            Đơn vị vận hành bãi container thông minh, cung cấp hạ tầng xếp dỡ hàng hải, kho vận logistics an toàn, tin cậy hàng đầu Việt Nam.
                        </p>
                    </div>

                    <div className="space-y-3">
                        <h3 className="font-extrabold text-sm text-gray-800 dark:text-white uppercase tracking-wider">Hỗ trợ đối tác</h3>
                        <ul className="space-y-2 text-xs">
                            <li>
                                <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-2">
                                    <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
                                    Hướng dẫn đăng ký lệnh Gate Pass
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-2">
                                    <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
                                    Chính sách bảo mật tài chính
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div className="space-y-3">
                        <h3 className="font-extrabold text-sm text-gray-800 dark:text-white uppercase tracking-wider">Hotline 24/7</h3>
                        <ul className="space-y-2 text-xs">
                            <li className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5 text-blue-500" />
                                <span>Phòng Thương vụ: 1900 6488</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5 text-blue-500" />
                                <span>Điều hành bãi (Yard): 1900 6489</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <Mail className="w-3.5 h-3.5 text-blue-500" />
                                <span className="lowercase">support@thanhcanghaiphong.online</span>
                            </li>
                        </ul>
                    </div>

                    <div className="space-y-3">
                        <h3 className="font-extrabold text-sm text-gray-800 dark:text-white uppercase tracking-wider">Địa chỉ trụ sở</h3>
                        <p className="text-xs flex gap-2">
                            <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                            <span>Số 8A Trần Phú, Máy Tơ, Ngô Quyền, Thành phố Hải Phòng, Việt Nam.</span>
                        </p>
                    </div>

                </div>

                <hr className="my-8 border-gray-100 dark:border-gray-800" />

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-gray-400 dark:text-gray-500">
                    <div>
                        © {new Date().getFullYear()} Cảng Hải Phòng. Bảo lưu mọi quyền đối soát tài chính Khách hàng doanh nghiệp.
                    </div>
                    <div className="flex gap-4">
                        <a href="#" className="hover:underline">Điều khoản sử dụng</a>
                        <span>•</span>
                        <a href="#" className="hover:underline">Chính sách bảo mật</a>
                    </div>
                </div>

            </div>
        </footer>
    );
}
