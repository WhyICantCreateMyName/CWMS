"use client";

import React, { useState, useEffect } from "react";
import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Pagination from "@/components/tables/Pagination";
import { useContracts } from "@/hooks/useContract";
import constants from "@/constants";
import { useRouter } from "next/navigation";

// Sub-components
import ContractTableHeader from "./ContractTableHeader";
import ContractTableRow from "./ContractTableRow";

export default function ContractTable() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const { data: contractData, isLoading, mutate } = useContracts({
    page
  });

  useEffect(() => {
    if (contractData && contractData.total) {
      setTotalPages(Math.ceil(contractData.total / constants.limit));
    }
  }, [contractData?.total]);

  const handleCreateClick = () => {
    router.push(constants.routes.dispatcher.contractCreate);
  };

  return (
    <>
      <PageBreadcrumb pageTitle="Danh sách hợp đồng" />
      <div className="space-y-6">
        <ComponentCard
          title="Hợp đồng đối tác"
          createButton
          onCreateButtonClick={handleCreateClick}
        >
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
            <div className="max-w-full overflow-x-auto">
              <Table>
                <ContractTableHeader />
                <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                  {isLoading ? (
                    <TableRow>
                      <TableCell
                        className="px-5 py-10 text-center text-gray-500"
                      >
                        Đang tải danh sách hợp đồng...
                      </TableCell>
                    </TableRow>
                  ) : contractData && contractData.data.length > 0 ? (
                    contractData.data.map((item, index) => (
                      <ContractTableRow
                        key={item.contractId}
                        item={item}
                        NO={(page - 1) * constants.limit + index + 1}
                        mutate={mutate}
                      />
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        className="px-5 py-10 text-center text-gray-500"
                      >
                        Chưa có hợp đồng nào được tạo.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {!isLoading && contractData && contractData.total > constants.limit && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            )}
          </div>
        </ComponentCard>
      </div>
    </>
  );
}
