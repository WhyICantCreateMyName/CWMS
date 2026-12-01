"use client";

import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
import IotDeviceHeader from "./TableHeader";
import IotDeviceRow from "./TableRow";
import { useEffect, useState, useRef } from "react";
import { useIotDevices, useIotDevice } from "@/hooks/useIotDevice";
import Pagination from "@/components/tables/Pagination";
import constants from "@/constants";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";
import { Upload, Circle, CheckCircle2, Printer } from "lucide-react";
import { Toast } from "@/context/ToastContext";
import { useSearch } from "@/context/SearchContext";

export default function IotDeviceTable() {
    const { searchQuery, setIsVisible, setPlaceholder, setSearchQuery } = useSearch();
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(constants.limit);
    const [status, setStatus] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const { data: response, isLoading, mutate } = useIotDevices({ page, status, limit, keyword: searchQuery });
    const { updateFirmware } = useIotDevice();

    useEffect(() => {
        setIsVisible(true);
        setPlaceholder("Tìm kiếm thiết bị theo tên, địa chỉ MAC...");
        return () => {
            setIsVisible(false);
            setSearchQuery("");
        };
    }, []);



    const [selectedMacs, setSelectedMacs] = useState<string[]>([]);

    const handleToggleAll = (checked: boolean) => {
        if (checked && response?.data) {
            setSelectedMacs(response.data.map(d => d.macAddress));
        } else {
            setSelectedMacs([]);
        }
    }

    const handleToggleRow = (mac: string, checked: boolean) => {
        if (checked) {
            setSelectedMacs(prev => [...prev, mac]);
        } else {
            setSelectedMacs(prev => prev.filter(m => m !== mac));
        }
    }

    const handleUpdateFirmware = async () => {
        if (selectedMacs.length === 0) {
            Toast.show({ title: "Thông báo", message: "Vui lòng chọn ít nhất một thiết bị", variant: "warning" });
            return;
        }
        fileInputRef.current?.click();
    }

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const result = await updateFirmware({ macAddresses: selectedMacs, file });
        if (result === 200) {
            Toast.show({ title: "Thành công", message: `Đã tải lên và gửi lệnh cập nhật tới ${selectedMacs.length} thiết bị`, variant: "success" });
            setSelectedMacs([]);
        }

        if (fileInputRef.current) fileInputRef.current.value = "";
    }

    const handleBulkPrintBarcode = () => {
        if (selectedMacs.length === 0) return;

        const selectedDevices = response?.data?.filter(d => selectedMacs.includes(d.macAddress)) || [];
        
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                    <head>
                        <title>In mã vạch hàng loạt</title>
                        <style>
                            @page { size: A4; margin: 10mm; }
                            body { margin: 0; font-family: sans-serif; background: #f5f5f5; }
                            .grid {
                                display: grid;
                                grid-template-columns: repeat(2, 1fr);
                                gap: 10px;
                                padding: 10px;
                            }
                            .label {
                                width: 85mm;
                                height: 50mm;
                                background: white;
                                border: 1px dashed #ccc;
                                display: flex;
                                flex-direction: column;
                                align-items: center;
                                justify-content: center;
                                padding: 5mm;
                                box-sizing: border-box;
                                page-break-inside: avoid;
                            }
                            .name { font-weight: bold; font-size: 14pt; margin-bottom: 5px; color: #333; text-align: center; }
                            .mac { font-size: 10pt; color: #666; margin-top: 5px; font-family: monospace; }
                            svg { width: 100%; height: auto; max-height: 25mm; }
                            @media print {
                                body { background: white; }
                                .label { border: 1px solid #eee; }
                            }
                        </style>
                    </head>
                    <body>
                        <div class="grid">
                            ${selectedDevices.map(device => `
                                <div class="label">
                                    <div class="name">${device.deviceName}</div>
                                    <svg id="barcode-${device.macAddress.replace(/:/g, '')}"></svg>
                                    <div class="mac">${device.macAddress}</div>
                                </div>
                            `).join('')}
                        </div>
                        <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
                        <script>
                            window.onload = function() {
                                ${selectedDevices.map(device => `
                                    JsBarcode("#barcode-${device.macAddress.replace(/:/g, '')}", "${device.macAddress}", {
                                        format: "CODE128",
                                        width: 2,
                                        height: 60,
                                        displayValue: false
                                    });
                                `).join('')}
                                setTimeout(() => {
                                    window.print();
                                    window.close();
                                }, 1000);
                            };
                        </script>
                    </body>
                </html>
            `);
            printWindow.document.close();
        }
    }

    const actions = [
        <button
            key="print-barcode"
            onClick={handleBulkPrintBarcode}
            disabled={selectedMacs.length === 0}
            className={`flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors ${selectedMacs.length > 0
                ? "bg-amber-500 text-white hover:bg-amber-600"
                : "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-800"
                }`}
        >
            <Printer size={16} />
            <span>In mã vạch ({selectedMacs.length})</span>
        </button>,
        <button
            key="update-firmware"
            onClick={handleUpdateFirmware}
            disabled={selectedMacs.length === 0}
            className={`flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors ${selectedMacs.length > 0
                ? "bg-blue-500 text-white hover:bg-blue-600"
                : "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-800"
                }`}
        >
            <Upload size={16} />
            <span>Cập nhật hàng loạt ({selectedMacs.length})</span>
        </button>
    ];

    const [optIndex, setOptIndex] = useState(0);
    const options = (
        <>
            {["Toàn bộ", "Sẵn sàng", "Đang dùng", "Bảo trì", "Thất lạc"].map((label, index) => (
                <DropdownItem
                    key={index}
                    className="!text-gray-500 dark:!text-gray-400 flex gap-2 items-center !pl-2 text-lg rounded-md"
                    onClick={() => {
                        setOptIndex(index);
                        if (index === 0) setStatus("");
                        else if (index === 1) setStatus("AVAILABLE");
                        else if (index === 2) setStatus("IN_USE");
                        else if (index === 3) setStatus("MAINTENANCE");
                        else setStatus("LOST");
                        setPage(1);
                    }}
                >
                    {optIndex === index ? (
                        <CheckCircle2 className="text-brand-500 w-4 h-4" />
                    ) : (
                        <Circle className="text-gray-400 w-4 h-4" />
                    )}
                    {label}
                </DropdownItem>
            ))}
        </>
    );

    return (
        <>
            <PageBreadcrumb pageTitle="Quản lý thiết bị IoT" />
            <div className="space-y-6">
                <ComponentCard
                    title="Danh sách cảm biến"
                    createButton
                    onCreateButtonClick={() => setIsCreating(true)}
                    optionButton
                    options={options}
                    actions={actions}
                >
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept=".bin"
                        className="hidden"
                    />
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
                        <div className="max-w-full overflow-x-auto">
                            <div className="min-w-[500px]">
                                <Table>
                                    <IotDeviceHeader
                                        isAllSelected={response?.data?.length ? selectedMacs.length === response.data.length : false}
                                        onToggleAll={handleToggleAll}
                                    />
                                    <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                                        {isCreating && (
                                            <IotDeviceRow
                                                setIsCreating={setIsCreating}
                                                mutate={mutate}
                                                NO={0}
                                            />
                                        )}
                                        {response && response.data && response.data.length > 0 ? (
                                            response.data.map((item, index) => (
                                                <IotDeviceRow
                                                    key={item.macAddress}
                                                    item={item}
                                                    NO={(page - 1) * constants.limit + index + 1}
                                                    mutate={mutate}
                                                    isSelected={selectedMacs.includes(item.macAddress)}
                                                    onToggle={(checked) => handleToggleRow(item.macAddress, checked)}
                                                />
                                            ))
                                        ) : (
                                            !isLoading && !isCreating && (
                                                <TableRow>
                                                    <TableCell className="px-4 py-10 text-center text-gray-500 text-theme-sm dark:text-gray-400">
                                                        Không có dữ liệu thiết bị
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                        {response && response.total > 0 && (
                            <Pagination
                                id="iot-device"
                                currentPage={page}
                                totalItems={response.total}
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
