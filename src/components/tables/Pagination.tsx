import React, { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/icons";
import { Toast } from "@/context/ToastContext";
import constants from "@/constants";

type PaginationProps = {
    id: string;
    currentPage: number;
    totalItems: number;
    limit?: number;
    onPageChange: (page: number) => void;
    onLimitChange?: (limit: number) => void;
};

export default function Pagination({
    id,
    currentPage,
    totalItems,
    limit = constants.limit,
    onPageChange,
    onLimitChange
}: PaginationProps) {
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const [jumpPage, setJumpPage] = useState("");

    React.useEffect(() => {
        const savedLimit = localStorage.getItem(`pagination_limit_${id}`);
        if (savedLimit && onLimitChange) {
            const parsedLimit = parseInt(savedLimit);
            if (parsedLimit !== limit) {
                onLimitChange(parsedLimit);
            }
        }
    }, [id]);

    const handleLimitChange = (newLimit: number) => {
        localStorage.setItem(`pagination_limit_${id}`, newLimit.toString());
        onLimitChange?.(newLimit);
    };

    const rangeSize = Math.min(3, totalPages);
    let startPage = Math.max(currentPage - 1, 1);
    if (startPage + rangeSize - 1 > totalPages) {
        startPage = Math.max(totalPages - rangeSize + 1, 1);
    }

    const middlePages = Array.from(
        { length: rangeSize },
        (_, i) => startPage + i
    );

    const filteredMiddlePages = middlePages.filter(p => p !== 1 && p !== totalPages);

    const showLeftEllipsis = totalPages >= 6 && middlePages[0] > 2;
    const showRightEllipsis = totalPages >= 6 && middlePages[middlePages.length - 1] < totalPages - 1;

    const handleJump = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            const page = parseInt(jumpPage);
            if (!isNaN(page) && page >= 1 && page <= totalPages) {
                onPageChange(page);
                setJumpPage("");
            }
            else {
                Toast.show({
                    title: "Lỗi",
                    message: "Số trang không hợp lệ",
                    variant: "error"
                })
            }
        }
    };

    const renderPageButton = (page: number) => (
        <button
            key={page}
            onClick={() => onPageChange(page)}
            className={`px-4 py-2 rounded ${currentPage === page
                ? "bg-brand-500 text-white"
                : "text-gray-700 dark:text-gray-400"
                } flex w-10 items-center justify-center h-10 rounded-lg text-sm font-medium hover:bg-blue-500/50 hover:text-brand-500 dark:hover:text-brand-500`}
        >
            {page}
        </button>
    );

    return (
        <div className="flex items-center justify-between p-4 bg-white dark:bg-transparent">
            <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">Hiển thị</span>
                <select
                    value={limit}
                    onChange={(e) => handleLimitChange(Number(e.target.value))}
                    className="h-10 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 px-2 text-sm focus:border-brand-500 focus:outline-none"
                >
                    {[10, 20, 50, 100].map(val => (
                        <option key={val} value={val}>{val}</option>
                    ))}
                </select>
                <span className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">bản ghi</span>
            </div>

            <div className="flex items-center gap-2">
                <button
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="flex items-center h-10 justify-center rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-gray-700 shadow-theme-xs hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.03] text-sm"
                >
                    <ChevronLeftIcon className="h-8 w-8 fill-gray-600 dark:fill-gray-400" />
                </button>

                <div className="flex items-center gap-1">
                    {renderPageButton(1)}
                    {showLeftEllipsis && <span className="px-1 text-gray-500">...</span>}
                    {filteredMiddlePages.map((page) => renderPageButton(page))}
                    {showRightEllipsis && <span className="px-1 text-gray-500">...</span>}
                    {totalPages > 1 && renderPageButton(totalPages)}
                </div>

                <button
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="flex items-center justify-center rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-gray-700 shadow-theme-xs text-sm hover:bg-gray-50 h-10 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.03]"
                >
                    <ChevronRightIcon className="h-8 w-8 fill-gray-600 dark:fill-gray-400" />
                </button>
            </div>

            <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">Đến trang</span>
                <input
                    type="number"
                    min="1"
                    max={totalPages}
                    value={jumpPage}
                    onChange={(e) => setJumpPage(e.target.value)}
                    onKeyDown={handleJump}
                    placeholder="Số"
                    className="w-16 h-10 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 text-center text-sm focus:border-brand-500 focus:outline-none"
                />
            </div>
        </div>
    );
}
