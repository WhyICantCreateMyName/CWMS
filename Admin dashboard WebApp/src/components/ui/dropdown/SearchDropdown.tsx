"use client";
import React, { useState, useEffect, useRef } from "react";

interface SearchDropdownProps<T> {
  items: T[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  getOptionLabel: (item: T) => string;
  getOptionValue: (item: T) => string;
  // A custom filter that can be passed from the parent to decide what to show
  // based on whether the user is actively searching (searchQuery is not empty)
  getFilteredItems?: (items: T[], searchQuery: string) => T[];
  disabled?: boolean;
  onSearchChange?: (q: string) => void;
}

export function SearchDropdown<T>({
  items,
  value,
  onChange,
  placeholder = "-- Chọn --",
  searchPlaceholder = "Tìm kiếm...",
  getOptionLabel,
  getOptionValue,
  getFilteredItems,
  disabled = false,
  onSearchChange,
}: SearchDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Reset search query when dropdown closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      onSearchChange?.("");
    }
  }, [isOpen, onSearchChange]);

  const selectedItem = items.find((item) => getOptionValue(item) === value);

  // Compute displayed options
  const displayItems = getFilteredItems
    ? getFilteredItems(items, searchQuery)
    : items.filter((item) =>
        getOptionLabel(item)
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      );

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full h-10 px-3 text-left text-theme-sm border rounded-lg bg-white dark:bg-gray-900 border-gray-200 dark:border-white/[0.1] text-gray-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-500 disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:cursor-not-allowed"
      >
        <span className={selectedItem ? "truncate" : "text-gray-400 truncate"}>
          {selectedItem ? getOptionLabel(selectedItem) : placeholder}
        </span>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 shadow-lg max-h-60 flex flex-col overflow-hidden">
          {/* Search Input */}
          <div className="p-2 border-b border-gray-100 dark:border-gray-800">
            <div className="relative">
              <input
                type="text"
                autoFocus
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  onSearchChange?.(val);
                }}
                className="w-full h-8 pl-8 pr-3 text-xs border rounded bg-transparent border-gray-200 dark:border-white/[0.1] text-gray-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              <svg
                className="absolute left-2.5 top-2.5 w-3 h-3 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* Options List */}
          <div className="flex-1 overflow-y-auto py-1">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange("");
                setIsOpen(false);
              }}
              className="w-full px-3 py-1.5 text-left text-xs text-gray-400 hover:bg-gray-50 dark:hover:bg-white/[0.03] transition-colors"
            >
              -- Chưa gán --
            </button>

            {displayItems.length > 0 ? (
              displayItems.map((item) => {
                const optVal = getOptionValue(item);
                const isSelected = optVal === value;
                return (
                  <button
                    key={optVal}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onChange(optVal);
                      setIsOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs transition-colors flex items-center justify-between ${
                      isSelected
                        ? "bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400 font-semibold"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                    }`}
                  >
                    <span className="truncate">{getOptionLabel(item)}</span>
                    {isSelected && (
                      <svg
                        className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 flex-shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-3 text-center text-xs text-gray-400">
                Không tìm thấy kết quả
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
