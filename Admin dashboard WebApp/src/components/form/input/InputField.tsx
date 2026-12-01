import React, { FC, InputHTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  success?: boolean;
  error?: boolean;
  hint?: string;
  variant?: "default" | "table";
  suffix?: string;
  textAlign?: "left" | "center" | "right";
}

const Input: FC<InputProps> = ({
  type = "text",
  className = "",
  disabled = false,
  success = false,
  error = false,
  hint,
  variant = "default",
  suffix,
  textAlign = "left",
  ...props
}) => {
  // Base styles for the input
  let baseClasses = "";
  let stateClasses = "";

  const textAlignClass = {
    left: "text-left",
    center: "text-center",
    right: "text-right"
  };

  if (variant === "table") {
    // Minimal style for table rows
    baseClasses = "h-auto bg-transparent px-2 py-2 rounded-md focus:text-black dark:focus:text-white transition-all duration-200";
    if (disabled) {
      stateClasses = "cursor-not-allowed border-none shadow-none text-gray-500 dark:text-gray-400";
    } else {
      stateClasses = "border-[2px] border-gray-400 focus:border-blue-500 outline-orange-500 text-gray-800 dark:text-gray-200";
    }
  } else {
    // Default form styles
    baseClasses = "h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 transition-all duration-200";
    if (disabled) {
      stateClasses = "text-gray-500 border-gray-300 cursor-not-allowed dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700 bg-gray-50/50";
    } else if (error) {
      stateClasses = "text-error-800 border-error-500 focus:ring-3 focus:ring-error-500/10 dark:text-error-400 dark:border-error-500";
    } else if (success) {
      stateClasses = "text-success-500 border-success-400 focus:ring-success-500/10 focus:border-success-300 dark:text-success-400 dark:border-success-500";
    } else {
      stateClasses = "bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-800";
    }
  }

  // Final merged classes
  const inputClasses = twMerge(baseClasses, stateClasses, textAlignClass[textAlign], className);

  return (
    <div className={twMerge("relative flex items-center gap-1", variant !== "table" && "w-full")}>
      <input
        type={type}
        disabled={disabled}
        className={inputClasses}
        {...props}
      />

      {suffix && (
        <span className="text-theme-sm font-semibold text-gray-500 dark:text-gray-400 select-none shrink-0 whitespace-nowrap">
          {suffix}
        </span>
      )}

      {/* Optional Hint Text */}
      {hint && (
        <p
          className={twMerge(
            "mt-1.5 text-xs",
            error ? "text-error-500" : success ? "text-success-500" : "text-gray-500"
          )}
        >
          {hint}
        </p>
      )}
    </div>
  );
};

export default Input;
