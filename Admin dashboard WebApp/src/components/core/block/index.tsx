"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { TransformWrapper, TransformComponent, useControls } from "react-zoom-pan-pinch";

import { useYardDetail } from "@/hooks/useYard";
import { useBlocks, useBlock } from "@/hooks/useBlock";
import { BlockInterface } from "@/types";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { ChevronLeftIcon, ZoomInIcon, ZoomOutIcon, MinimizeIcon } from "@/icons";
import { MousePointer2, Square, Hand, Save, Trash2, Plus } from "lucide-react";
import { Toast } from "@/context/ToastContext";

const Controls = () => {
    const { zoomIn, zoomOut, resetTransform } = useControls();
    return (
        <div className="absolute bottom-4 right-4 z-10 flex gap-2 rounded-lg bg-white/80 p-2 shadow-lg backdrop-blur-sm border border-gray-200">
            <button onClick={() => zoomIn()} className="p-2 rounded hover:bg-gray-200 text-gray-700" title="Phóng to">
                <ZoomInIcon size={20} />
            </button>
            <button onClick={() => zoomOut()} className="p-2 rounded hover:bg-gray-200 text-gray-700" title="Thu nhỏ">
                <ZoomOutIcon size={20} />
            </button>
            <button onClick={() => resetTransform()} className="p-2 rounded hover:bg-gray-200 text-gray-700" title="Về mặc định">
                <MinimizeIcon size={20} />
            </button>
        </div>
    );
};

export default function BlockComponent({ id }: { id: string }) {
    const yardId = parseInt(id);

    const { data: yardDetail, error: yardError, isLoading: yardLoading } = useYardDetail(yardId);
    const { data: blocksResponse, isLoading: blocksLoading } = useBlocks(yardId);
    const { createBlock, updateBlock, deleteBlock, isCreatingBlock, isUpdatingBlock } = useBlock();


    const [mode, setMode] = useState<"GRAB" | "SELECT" | "DRAW">("GRAB");
    const [blocks, setBlocks] = useState<any[]>([]);
    const [deletedBlockIds, setDeletedBlockIds] = useState<number[]>([]); // Lưu vết các block bị xóa để gọi API


    const [draftBlock, setDraftBlock] = useState<{ x: number, y: number, w: number, h: number } | null>(null);
    const [selectedBlockId, setSelectedBlockId] = useState<number | string | null>(null);
    const [draggingBlockId, setDraggingBlockId] = useState<number | string | null>(null);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (blocksResponse) {
            const loadedBlocks = blocksResponse.map((b: BlockInterface.Block) => ({
                id: b.blockId,
                name: b.blockName,
                x: b.position?.[0] || 0,
                y: b.position?.[1] || 0,
                w: b.position?.[2] || 150,
                h: b.position?.[3] || 80,
                maxBays: b.maxBays,
                maxRows: b.maxRows,
                maxTiers: b.maxTiers,
                defaultStackWeightLimit: b.defaultStackWeightLimit,
                preferredSizeTeu: b.preferredSizeTeu || 1.0,
                blockExceptions: b.blockExceptions || [],
                isNew: false
            }));
            setBlocks(loadedBlocks);
        }
    }, [blocksResponse]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setSelectedBlockId(null);
                setDraggingBlockId(null);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    // --- XỬ LÝ SỰ KIỆN VẼ & KÉO THẢ TRÊN BẢN ĐỒ ---
    const handleContainerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (mode === "SELECT") {
            setSelectedBlockId(null);
            return;
        }
        if (mode !== "DRAW" || !containerRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        setDraftBlock({ x, y, w: 0, h: 0 });
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handleContainerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (mode !== "DRAW" || !draftBlock || !containerRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        setDraftBlock({
            ...draftBlock,
            w: (e.clientX - rect.left) - draftBlock.x,
            h: (e.clientY - rect.top) - draftBlock.y,
        });
    };

    const handleContainerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (mode !== "DRAW" || !draftBlock) return;

        if (Math.abs(draftBlock.w) > 20 && Math.abs(draftBlock.h) > 20) {
            const tempId = `temp_${Date.now()}`;
            const newBlock = {
                id: tempId,
                x: draftBlock.w < 0 ? draftBlock.x + draftBlock.w : draftBlock.x,
                y: draftBlock.h < 0 ? draftBlock.y + draftBlock.h : draftBlock.y,
                w: Math.abs(draftBlock.w),
                h: Math.abs(draftBlock.h),
                name: `Block Mới`,
                maxBays: 10,
                maxRows: 5,
                maxTiers: 5,
                defaultStackWeightLimit: 100,
                preferredSizeTeu: 1.0,
                blockExceptions: [],
                isNew: true // Đánh dấu là block mới vẽ
            };
            setBlocks([...blocks, newBlock]);
            setSelectedBlockId(tempId);
        }

        setDraftBlock(null);
        e.currentTarget.releasePointerCapture(e.pointerId);
        setMode("SELECT");
    };

    // --- XỬ LÝ TƯƠNG TÁC VỚI BLOCK ĐÃ VẼ ---
    const handleBlockPointerDown = (e: React.PointerEvent<HTMLDivElement>, block: any) => {
        if (mode === "SELECT") {
            e.stopPropagation();
            setSelectedBlockId(block.id);
            setDraggingBlockId(block.id);
            if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                setDragOffset({
                    x: (e.clientX - rect.left) - block.x,
                    y: (e.clientY - rect.top) - block.y
                });
            }
            e.currentTarget.setPointerCapture(e.pointerId);
        }
    };

    const handleBlockPointerMove = (e: React.PointerEvent<HTMLDivElement>, block: any) => {
        if (mode === "SELECT" && draggingBlockId === block.id && containerRef.current) {
            e.stopPropagation();
            const rect = containerRef.current.getBoundingClientRect();
            setBlocks(blocks.map(b => b.id === block.id ? {
                ...b,
                x: (e.clientX - rect.left) - dragOffset.x,
                y: (e.clientY - rect.top) - dragOffset.y
            } : b));
        }
    };

    const handleBlockPointerUp = (e: React.PointerEvent<HTMLDivElement>, block: any) => {
        if (mode === "SELECT" && draggingBlockId === block.id) {
            e.stopPropagation();
            setDraggingBlockId(null);
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
    };

    const updateSelectedBlock = (updates: any) => {
        if (!selectedBlockId) return;
        setBlocks(blocks.map(b => b.id === selectedBlockId ? { ...b, ...updates } : b));
    };

    const handleSaveMap = async () => {
        try {
            for (const delId of deletedBlockIds) {
                await deleteBlock({ blockId: delId });
            }

            for (const b of blocks) {
                const payload: BlockInterface.CreateBlock = {
                    blockName: b.name,
                    yardId: yardId,
                    defaultStackWeightLimit: b.defaultStackWeightLimit,
                    maxBays: b.maxBays,
                    maxRows: b.maxRows,
                    maxTiers: b.maxTiers,
                    position: [Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)],
                    preferredSizeTeu: b.preferredSizeTeu,
                    blockExceptions: b.blockExceptions
                };

                if (b.isNew) {
                    await createBlock({ ...payload });
                } else {
                    await updateBlock({ blockId: b.id as number, data: payload });
                }
            }
            Toast.show({ title: "Thành công", message: "Đã lưu sơ đồ bãi thành công!", variant: "success" });
            setDeletedBlockIds([]); // Xóa vết
        } catch (err) {
            console.error("Lỗi khi lưu sơ đồ:", err);
            Toast.show({ title: "Lỗi", message: "Có lỗi xảy ra khi lưu sơ đồ.", variant: "error" });
        }
    };

    // --- RENDER GIAO DIỆN NGOẠI LỆ ---
    if (yardLoading || blocksLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Đang tải sơ đồ bãi...</p>
                </div>
            </div>
        );
    }

    if (yardError || !yardDetail) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-gray-50">
                <div className="text-center text-red-600 p-8 bg-white rounded-lg shadow-md">
                    <p className="text-xl font-bold">Lỗi!</p>
                    <p className="mt-2">Không thể lấy thông tin chi tiết của Yard.</p>
                    <Link href="/admin/yards" className="mt-4 inline-block text-blue-600 hover:underline">Quay lại danh sách</Link>
                </div>
            </div>
        );
    }

    if (!yardDetail._2dMapUrl) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-gray-50">
                <div className="text-center p-8 bg-white rounded-lg shadow-md">
                    <h2 className="text-2xl font-semibold text-gray-800">Yard chưa có sơ đồ</h2>
                    <p className="mt-2 text-gray-600">Vui lòng upload ảnh bản đồ 2D (SVG/PNG) trước.</p>
                    <Link href="/admin/yards" className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-700 transition-colors">
                        <ChevronLeftIcon size={18} /> Quay lại danh sách
                    </Link>
                </div>
            </div>
        );
    }

    const selectedBlockData = blocks.find(b => b.id === selectedBlockId);

    // --- RENDER GIAO DIỆN CHÍNH ---
    return (
        <>
            <PageBreadcrumb pageTitle="Block" />
            <div className="flex flex-col h-[calc(100vh-80px)] w-full bg-gray-100 overflow-hidden">

                {/* HEADER */}
                <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-gray-200 shadow-sm z-10">
                    <div className="flex items-center gap-4">
                        <Link href="/admin/yards" className="p-2 rounded-full hover:bg-gray-100 text-gray-600" title="Quay lại danh sách">
                            <ChevronLeftIcon size={22} />
                        </Link>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900">Thiết kế Sơ đồ & Block</h1>
                            <p className="text-sm text-gray-500">Đang thao tác trên: <span className="font-medium text-gray-700">{yardDetail.yardName}</span></p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 font-medium text-sm">Hủy thay đổi</button>
                        <button
                            onClick={handleSaveMap}
                            disabled={isCreatingBlock || isUpdatingBlock}
                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium text-sm shadow-sm flex items-center gap-2 disabled:bg-blue-300"
                        >
                            <Save size={16} />
                            {isCreatingBlock || isUpdatingBlock ? "Đang lưu..." : "Lưu bản đồ"}
                        </button>
                    </div>
                </header>

                <main className="flex-1 relative flex w-full h-full overflow-hidden bg-gray-200">

                    {/* TOOLBAR BÊN TRÁI */}
                    <div className="w-16 bg-white border-r border-gray-200 z-10 flex flex-col items-center py-4 gap-4 shadow-sm">
                        <button onClick={() => setMode("GRAB")} className={`p-3 rounded-lg transition-colors ${mode === "GRAB" ? "bg-blue-100 text-blue-600" : "text-gray-500 hover:bg-gray-100"}`} title="Kéo thả bản đồ (Pan)">
                            <Hand size={24} />
                        </button>
                        <button onClick={() => setMode("SELECT")} className={`p-3 rounded-lg transition-colors ${mode === "SELECT" ? "bg-blue-100 text-blue-600" : "text-gray-500 hover:bg-gray-100"}`} title="Chọn & Di chuyển (Select)">
                            <MousePointer2 size={24} />
                        </button>
                        <button onClick={() => setMode("DRAW")} className={`p-3 rounded-lg transition-colors ${mode === "DRAW" ? "bg-blue-100 text-blue-600" : "text-gray-500 hover:bg-gray-100"}`} title="Vẽ Block mới (Draw)">
                            <Square size={24} />
                        </button>
                    </div>

                    {/* VÙNG CHỨA BẢN ĐỒ CANVAS */}
                    <div className="flex-1 relative overflow-hidden contents-center">
                        <TransformWrapper
                            initialScale={1} minScale={0.2} maxScale={5} centerOnInit={true} wheel={{ step: 0.1 }}
                            panning={{ disabled: mode !== "GRAB", velocityDisabled: true }}
                        >
                            <Controls />
                            <TransformComponent wrapperClass="!w-full !h-full contents-center" contentClass="contents-center">
                                <div
                                    ref={containerRef}
                                    className="relative inline-block"
                                    onPointerDown={handleContainerPointerDown}
                                    onPointerMove={handleContainerPointerMove}
                                    onPointerUp={handleContainerPointerUp}
                                    style={{ cursor: mode === "DRAW" ? "crosshair" : mode === "GRAB" ? "grab" : "default" }}
                                >
                                    <img src={yardDetail._2dMapUrl} alt="Map" className="max-w-none shadow-2xl rounded-sm border-2 border-white block pointer-events-none select-none" />

                                    {/* Vẽ các Block */}
                                    {blocks.map((b) => (
                                        <div
                                            key={b.id}
                                            onPointerDown={(e) => handleBlockPointerDown(e, b)}
                                            onPointerMove={(e) => handleBlockPointerMove(e, b)}
                                            onPointerUp={(e) => handleBlockPointerUp(e, b)}
                                            className={`absolute flex items-center justify-center text-sm font-bold shadow-sm transition-colors ${selectedBlockId === b.id
                                                ? "border-2 border-blue-700 bg-blue-500/50 text-white z-10 cursor-move"
                                                : "border-2 border-blue-600 bg-blue-500/30 text-blue-900 hover:bg-blue-500/40 cursor-pointer"
                                                }`}
                                            style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
                                        >
                                            {b.name}
                                        </div>
                                    ))}

                                    {draftBlock && (
                                        <div className="absolute border-2 border-dashed border-blue-600 bg-blue-400/20"
                                            style={{
                                                left: draftBlock.w < 0 ? draftBlock.x + draftBlock.w : draftBlock.x,
                                                top: draftBlock.h < 0 ? draftBlock.y + draftBlock.h : draftBlock.y,
                                                width: Math.abs(draftBlock.w), height: Math.abs(draftBlock.h),
                                            }}
                                        />
                                    )}
                                </div>
                            </TransformComponent>
                        </TransformWrapper>
                    </div>

                    {/* BẢNG THUỘC TÍNH BÊN PHẢI */}
                    <div className="w-80 bg-white border-l border-gray-200 z-10 flex flex-col shadow-sm overflow-y-auto">
                        {selectedBlockData ? (
                            <div className="p-5 flex flex-col gap-5">
                                <h2 className="text-lg font-bold text-gray-900 border-b pb-2">Thuộc tính Block</h2>

                                <div className="flex flex-col gap-1.5">
                                    <label className="text-sm font-semibold text-gray-700">Tên Block</label>
                                    <input type="text" value={selectedBlockData.name} onChange={(e) => updateSelectedBlock({ name: e.target.value })} className="border border-gray-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label className="text-sm font-semibold text-gray-700">Sức chứa (Ma trận)</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs text-gray-500">Bays</span>
                                            <input type="number" min="0" value={selectedBlockData.maxBays} onChange={(e) => updateSelectedBlock({ maxBays: parseInt(e.target.value) || 0 })} className="border border-gray-300 rounded-md p-1.5 text-sm text-center outline-none focus:border-blue-500" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs text-gray-500">Rows</span>
                                            <input type="number" min="0" value={selectedBlockData.maxRows} onChange={(e) => updateSelectedBlock({ maxRows: parseInt(e.target.value) || 0 })} className="border border-gray-300 rounded-md p-1.5 text-sm text-center outline-none focus:border-blue-500" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs text-gray-500">Tiers</span>
                                            <input type="number" min="0" value={selectedBlockData.maxTiers} onChange={(e) => updateSelectedBlock({ maxTiers: parseInt(e.target.value) || 0 })} className="border border-gray-300 rounded-md p-1.5 text-sm text-center outline-none focus:border-blue-500" />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-sm font-semibold text-gray-700">Trọng tải mặc định (Tấn)</label>
                                        <input type="number" min="0" value={selectedBlockData.defaultStackWeightLimit} onChange={(e) => updateSelectedBlock({ defaultStackWeightLimit: parseFloat(e.target.value) || 0 })} className="border border-gray-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-sm font-semibold text-gray-700">Loại TEU ưu tiên</label>
                                        <select
                                            value={selectedBlockData.preferredSizeTeu}
                                            onChange={(e) => updateSelectedBlock({ preferredSizeTeu: parseFloat(e.target.value) || 1.0 })}
                                            className="border border-gray-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                                        >
                                            <option value={1.0}>1.0 TEU (20/40ft)</option>
                                            <option value={2.0}>2.0 TEU (40ft Only)</option>
                                            <option value={2.25}>2.25 TEU (45ft Only)</option>
                                        </select>
                                    </div>
                                </div>

                                {/* QUẢN LÝ BLOCK EXCEPTIONS */}
                                <div className="flex flex-col gap-2 pt-2 border-t mt-2">
                                    <div className="flex justify-between items-center">
                                        <label className="text-sm font-semibold text-gray-700">Vùng Khuyết / Ngoại lệ</label>
                                        <button
                                            className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-200 hover:bg-blue-100 flex items-center gap-1 font-medium"
                                            onClick={() => {
                                                const currentExc = selectedBlockData.blockExceptions || [];
                                                updateSelectedBlock({ blockExceptions: [...currentExc, { fromBay: 1, toBay: 1, fromRow: 1, toRow: 1, fromTier: 1, toTier: 1, type: "DISABLED" }] });
                                            }}
                                        >
                                            <Plus size={12} /> Thêm vùng
                                        </button>
                                    </div>

                                    <div className="flex flex-col gap-2 mt-1">
                                        {selectedBlockData.blockExceptions?.map((exc: any, index: number) => (
                                            <div key={index} className="bg-gray-50 p-2 border border-gray-200 rounded-md relative text-xs flex flex-col gap-1.5">
                                                <button
                                                    className="absolute top-1.5 right-1.5 text-gray-400 hover:text-red-500"
                                                    onClick={() => {
                                                        const newExc = [...selectedBlockData.blockExceptions];
                                                        newExc.splice(index, 1);
                                                        updateSelectedBlock({ blockExceptions: newExc });
                                                    }}
                                                >
                                                    <Trash2 size={14} />
                                                </button>

                                                <div className="font-semibold text-gray-600 pr-4">Ngoại lệ #{index + 1}</div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <label className="flex flex-col gap-0.5">
                                                        <span className="text-[10px] text-gray-500 uppercase">Loại</span>
                                                        <select
                                                            value={exc.type || "WEIGHT_LIMIT_OVERRIDE"}
                                                            onChange={(e) => {
                                                                const newExc = [...selectedBlockData.blockExceptions];
                                                                newExc[index].type = e.target.value;
                                                                updateSelectedBlock({ blockExceptions: newExc });
                                                            }}
                                                            className="border border-gray-300 rounded p-1 outline-none focus:border-blue-500 bg-white"
                                                        >
                                                            <option value="WEIGHT_LIMIT_OVERRIDE">Ghi đè trọng tải</option>
                                                            <option value="DISABLED">Khuyết (Disabled)</option>
                                                            <option value="REEFER_ONLY">Chỉ Hàng Lạnh</option>
                                                        </select>
                                                    </label>
                                                    <label className="flex flex-col gap-0.5">
                                                        <span className="text-[10px] text-gray-500 uppercase">Tải trọng (Tấn)</span>
                                                        <input
                                                            type="number"
                                                            value={exc.weightLimitOverride || ""}
                                                            onChange={(e) => {
                                                                const newExc = [...selectedBlockData.blockExceptions];
                                                                newExc[index].weightLimitOverride = parseFloat(e.target.value) || 0;
                                                                updateSelectedBlock({ blockExceptions: newExc });
                                                            }}
                                                            placeholder="Mặc định"
                                                            className="border border-gray-300 rounded p-1 outline-none focus:border-blue-500"
                                                        />
                                                    </label>
                                                </div>
                                                <div className="grid grid-cols-4 gap-1 items-center mt-1">
                                                    <span className="text-[10px] text-gray-500 uppercase col-span-4 mb-[-2px]">Khoảng Bay (Từ-Đến)</span>
                                                    <input type="number" value={exc.fromBay} onChange={e => { const arr = [...selectedBlockData.blockExceptions]; arr[index].fromBay = parseInt(e.target.value) || 0; updateSelectedBlock({ blockExceptions: arr }) }} className="col-span-2 border p-1 rounded text-center" />
                                                    <input type="number" value={exc.toBay} onChange={e => { const arr = [...selectedBlockData.blockExceptions]; arr[index].toBay = parseInt(e.target.value) || 0; updateSelectedBlock({ blockExceptions: arr }) }} className="col-span-2 border p-1 rounded text-center" />

                                                    <span className="text-[10px] text-gray-500 uppercase col-span-4 mt-1 mb-[-2px]">Khoảng Row (Từ-Đến)</span>
                                                    <input type="number" value={exc.fromRow} onChange={e => { const arr = [...selectedBlockData.blockExceptions]; arr[index].fromRow = parseInt(e.target.value) || 0; updateSelectedBlock({ blockExceptions: arr }) }} className="col-span-2 border p-1 rounded text-center" />
                                                    <input type="number" value={exc.toRow} onChange={e => { const arr = [...selectedBlockData.blockExceptions]; arr[index].toRow = parseInt(e.target.value) || 0; updateSelectedBlock({ blockExceptions: arr }) }} className="col-span-2 border p-1 rounded text-center" />
                                                </div>
                                            </div>
                                        ))}
                                        {(!selectedBlockData.blockExceptions || selectedBlockData.blockExceptions.length === 0) && (
                                            <div className="text-center p-3 border border-dashed border-gray-300 rounded text-xs text-gray-400">
                                                Block này có hình chữ nhật nguyên vẹn.
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* NÚT XÓA BLOCK */}
                                <button
                                    className="mt-6 w-full py-2 bg-red-50 text-red-600 font-semibold rounded-md border border-red-200 hover:bg-red-100 transition-colors flex justify-center items-center gap-2"
                                    onClick={() => {
                                        if (!selectedBlockData.isNew) {
                                            setDeletedBlockIds([...deletedBlockIds, selectedBlockData.id]);
                                        }
                                        setBlocks(blocks.filter(b => b.id !== selectedBlockId));
                                        setSelectedBlockId(null);
                                    }}
                                >
                                    <Trash2 size={16} /> Xóa Block
                                </button>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-6 text-center">
                                <MousePointer2 size={48} className="mb-4 opacity-30" />
                                <p className="text-sm font-medium">Chọn một Block trên bản đồ để xem và chỉnh sửa thuộc tính</p>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </>
    );
}