"use client";

import React, { useState, useEffect } from "react";
import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { useInventoryLedgers } from "@/hooks/useInventoryLedger";
import Pagination from "@/components/tables/Pagination";
import constants from "@/constants";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import InventoryLedgerHeader from "./TableHeader";
import InventoryLedgerRow from "./TableRow";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";
import { RadioButtonCheckedIcon, RadioButtonUncheckedIcon } from "@/icons";

const LEDGER_STATUS_OPTIONS = [
    { value: "", label: "Toàn bộ" },
    { value: "IN_YARD", label: "📦 Đang lưu bãi" },
    { value: "EXPORTED", label: "🚢 Đã xuất bãi" },
    { value: "MOVED", label: "🔄 Đã di chuyển" },
];

export default function InventoryLedgerTable() {
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(constants.limit);
    const [status, setStatus] = useState("");
    const [isoCode, setIsoCode] = useState("");
    const [optIndex, setOptIndex] = useState(0);

    const { data: responseData, isLoading: loading, mutate } = useInventoryLedgers({
        isoCode: isoCode || undefined,
        status: status || undefined,
        page: page,
        limit: limit
    });

    console.log("responseData", responseData);

    const ledgers = responseData?.data ?? [];

    // Reset page when filters change
    useEffect(() => {
        setPage(1);
    }, [isoCode, status]);

    const option = (
        <>
            {LEDGER_STATUS_OPTIONS.map((o, index) => (
                <DropdownItem
                    key={index}
                    className="!text-gray-500 dark:!text-gray-400 flex gap-2 items-center !pl-2 text-lg rounded-md"
                    onClick={() => {
                        setOptIndex(index);
                        setStatus(o.value);
                    }}
                >
                    {optIndex === index ? (
                        <RadioButtonCheckedIcon className="fill-brand-500 w-4 h-4" />
                    ) : (
                        <RadioButtonUncheckedIcon className="fill-gray-400 w-4 h-4" />
                    )}
                    {o.label}
                </DropdownItem>
            ))}
        </>
    );

    return (
        <>
            <PageBreadcrumb pageTitle="Sổ cái kho bãi" />
            <div className="space-y-6">
                <ComponentCard
                    title="Lịch sử biến động"
                    optionButton
                    options={option}
                >
                    <div className="mb-4 flex gap-3">
                        <input
                            type="text"
                            placeholder="🔍 Tìm theo mã container..."
                            value={isoCode}
                            onChange={(e) => setIsoCode(e.target.value)}
                            className="h-10 flex-1 max-w-sm rounded-lg border border-gray-200 dark:border-white/[0.05] bg-transparent px-4 text-sm outline-none focus:border-brand-500"
                        />
                        <button
                            onClick={() => mutate()}
                            className="h-10 px-4 rounded-lg bg-gray-100 dark:bg-white/[0.05] text-sm font-medium hover:bg-gray-200 dark:hover:bg-white/[0.1] transition-colors"
                        >
                            Làm mới
                        </button>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
                        <div className="max-w-full overflow-x-auto">
                            <div className="min-w-[1000px]">
                                <Table>
                                    <InventoryLedgerHeader />
                                    <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                                        {loading ? (
                                            Array.from({ length: 5 }).map((_, i) => (
                                                <TableRow key={i}>
                                                    <TableCell colSpan={7} className="px-5 py-4">
                                                        <div className="h-6 w-full animate-pulse bg-gray-100 dark:bg-white/[0.05] rounded" />
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : ledgers.length > 0 ? (
                                            ledgers.map((item: any) => (
                                                <InventoryLedgerRow key={item.ledgerId} item={item} />
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={7} className="px-5 py-8 text-center text-gray-500">
                                                    Không có dữ liệu lưu kho nào
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>

                        {responseData && responseData.total > 0 && (
                            <Pagination
                                id="inventory-ledger"
                                currentPage={page}
                                totalItems={responseData.total}
                                limit={limit}
                                onPageChange={setPage}
                                onLimitChange={setLimit}
                            />
                        )}
                    </div>
                </ComponentCard>
            </div>
        </>
    );
}
