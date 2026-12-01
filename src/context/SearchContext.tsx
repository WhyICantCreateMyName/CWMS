"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";

interface SearchContextType {
  rawQuery: string;
  setRawQuery: (query: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  placeholder: string;
  setPlaceholder: (placeholder: string) => void;
  isVisible: boolean;
  setIsVisible: (visible: boolean) => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

export const SearchProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [rawQuery, setRawQuery] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [placeholder, setPlaceholder] = useState("Tìm kiếm nhanh...");
  const [isVisible, setIsVisible] = useState(false);

  // Tự động debounce rawQuery sang searchQuery sau 350ms để giảm tần suất gọi API
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchQuery(rawQuery);
    }, 350);

    return () => {
      clearTimeout(handler);
    };
  }, [rawQuery]);

  // Hàm ép đặt giá trị tìm kiếm ngay lập tức (thường dùng khi reset lúc unmount trang)
  const forceSetSearchQuery = useCallback((query: string) => {
    setRawQuery(query);
    setSearchQuery(query);
  }, []);

  return (
    <SearchContext.Provider
      value={{
        rawQuery,
        setRawQuery,
        searchQuery,
        setSearchQuery: forceSetSearchQuery,
        placeholder,
        setPlaceholder,
        isVisible,
        setIsVisible,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
};

export const useSearch = () => {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error("useSearch must be used within a SearchProvider");
  }
  return context;
};
