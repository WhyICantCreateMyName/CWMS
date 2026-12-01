"use client";

import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
import ContainerHeader from "./TableHeader";
import ContainerRow from "./TableRow";
import { ContainerInterface } from "@/types";
import { useEffect, useState } from "react";
import { useContainers } from "@/hooks/useContainer";
import Pagination from "@/components/tables/Pagination";
import constants from "@/constants";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";
import { RadioButtonCheckedIcon, RadioButtonUncheckedIcon } from "@/icons";
import { useSearch } from "@/context/SearchContext";

export default function ContainerTable() {
    const { searchQuery, setIsVisible, setPlaceholder, setSearchQuery } = useSearch();
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(constants.limit);
    const [status, setStatus] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    const { data: containers, isLoading, error, mutate } = useContainers({ page, status, limit, keyword: searchQuery });

    useEffect(() => {
        setIsVisible(true);
        setPlaceholder("Tìm kiếm container theo số ISO Code...");
        return () => {
            setIsVisible(false);
            setSearchQuery("");
        };
    }, []);



    const [optIndex, setOptIndex] = useState(0);
    const option = (
        <>
            {["Toàn bộ", "Đang hoạt động", "Không hoạt động"].map((label, index) => (
                <DropdownItem
                    key={index}
                    className="!text-gray-500 dark:!text-gray-400 flex gap-2 items-center !pl-2 text-lg rounded-md"
                    onClick={() => {
                        setOptIndex(index);
                        if (index === 0) setStatus("");
                        else if (index === 1) setStatus("Active");
                        else setStatus("Inactive");
                    }}
                >
                    {optIndex === index ? (
                        <RadioButtonCheckedIcon className="fill-gray-800 dark:fill-white/90 w-4 h-4" />
                    ) : (
                        <RadioButtonUncheckedIcon className="fill-gray-800 dark:fill-white/90 w-4 h-4" />
                    )}
                    {label}
                </DropdownItem>
            ))}
        </>
    );

    return (
        <>
            <PageBreadcrumb pageTitle="Container" />
            <div className="space-y-6">
                <ComponentCard title="Danh sách" createButton onCreateButtonClick={() => setIsCreating(true)} optionButton options={option}>
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
                        <div className="max-w-full overflow-x-auto">
                            <div className="min-w-[500px]">
                                <Table>
                                    <ContainerHeader />
                                    <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                                        {isCreating && (
                                            <ContainerRow
                                                setIsCreating={setIsCreating}
                                            />
                                        )}
                                        {containers && containers.data && containers.data.length > 0 ? (
                                            containers.data.map((item, index) => (
                                                <ContainerRow key={item.isoCode} item={item} NO={index + 1} mutate={mutate} />
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400 col-span-8">
                                                    Không có dữ liệu
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>

                            </div>
                        </div>
                        {containers && containers.total > 0 && (
                            <Pagination
                                id="container"
                                currentPage={page}
                                totalItems={containers.total}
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
