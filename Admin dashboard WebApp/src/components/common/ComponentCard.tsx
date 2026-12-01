"use client";
import React, { useState } from "react";
import { MoreVertical, MoreHorizontal, Plus } from "lucide-react";

interface ComponentCardProps {
    title: string;
    children: React.ReactNode;
    className?: string;
    desc?: string;
    createButton?: boolean;
    optionButton?: boolean;
    onCreateButtonClick?: () => void;
    options?: React.ReactNode;
    actions?: React.ReactNode[];
}

const ComponentCard: React.FC<ComponentCardProps> = ({
    title,
    children,
    className = "",
    desc = "",
    createButton,
    onCreateButtonClick,
    optionButton,
    options,
    actions = [],
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isActionsOpen, setIsActionsOpen] = useState(false);

    return (
        <div
            className={`rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] ${className}`}
        >
            <div className="flex justify-between items-start">
                <div className="px-6 py-5">
                    <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
                        {title}
                    </h3>
                    {desc && (
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            {desc}
                        </p>
                    )}
                </div>

                <div className="flex items-center gap-2 pr-4 pt-4">
                    <div className="hidden md:flex items-center gap-2">
                        {actions.map((action, index) => (
                            <div key={index}>{action}</div>
                        ))}
                        {createButton && (
                            <button
                                onClick={onCreateButtonClick}
                                className="flex h-9 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
                            >
                                <Plus className="h-4 w-4" />
                                <span>Thêm mới</span>
                            </button>
                        )}
                    </div>

                    <div className="md:hidden relative">
                        <button
                            onClick={() => setIsActionsOpen(!isActionsOpen)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                        >
                            <MoreVertical className="h-4 w-4" />
                        </button>

                        {isActionsOpen && (
                            <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-gray-200 bg-white p-2 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                                <div className="flex flex-col gap-1">
                                    {actions.map((action, index) => (
                                        <div key={index} className="w-full text-left" onClick={() => setIsActionsOpen(false)}>
                                            {action}
                                        </div>
                                    ))}
                                    {createButton && (
                                        <button
                                            onClick={() => {
                                                onCreateButtonClick?.();
                                                setIsActionsOpen(false);
                                            }}
                                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700"
                                        >
                                            <Plus className="h-4 w-4" />
                                            <span>Thêm mới</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {optionButton && (
                        <div className="relative">
                            <button
                                onClick={() => setIsOpen(!isOpen)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </button>

                            {isOpen && (
                                <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-gray-200 bg-white p-2 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                                    {options}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="p-6">
                <div className="space-y-6">{children}</div>
            </div>
        </div>
    );
};

export default ComponentCard;
