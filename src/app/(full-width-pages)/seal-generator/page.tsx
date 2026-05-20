"use client";

import React, { useState } from "react";
import { QrCode, Copy, RefreshCw, ClipboardCheck } from "lucide-react";

export default function SimpleSealGenerator() {
  const [sealCode, setSealCode] = useState("HC8493012");
  const [isCopied, setIsCopied] = useState(false);

  const generateSeal = () => {
    const randomDigits = Math.floor(1000000 + Math.random() * 9000000).toString();
    setSealCode(`HC${randomDigits}`);
    setIsCopied(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sealCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(sealCode)}&color=0f172a&bgcolor=ffffff&qzone=2`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-72 h-72 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Simplified Card */}
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 flex flex-col items-center shadow-2xl relative overflow-hidden backdrop-blur-sm">

        {/* Title */}
        <div className="flex items-center gap-2 mb-6">
          <QrCode className="w-5 h-5 text-yellow-500" />
          <h1 className="text-sm font-bold uppercase tracking-widest text-slate-400">Sinh kẹp chì Container</h1>
        </div>

        {/* Generate Button */}
        <button
          onClick={generateSeal}
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-slate-950 font-black py-4 px-6 rounded-2xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-yellow-500/10 text-base"
        >
          <RefreshCw className="w-5 h-5 animate-spin-hover" />
          <span>Sinh kẹp chì ngẫu nhiên</span>
        </button>

        {/* Output Area */}
        <div className="w-full mt-8 pt-8 border-t border-slate-800 flex flex-col items-center">

          {/* Display Seal Code */}
          <div className="text-center mb-6">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest block mb-1">Mã kẹp chì (Bolt Seal ID)</span>
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl font-mono font-black text-slate-100 tracking-wider">
                {sealCode}
              </span>
              <button
                onClick={copyToClipboard}
                className="p-2 hover:bg-slate-850 rounded-lg text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                title="Sao chép mã"
              >
                {isCopied ? (
                  <ClipboardCheck className="w-5 h-5 text-green-400" />
                ) : (
                  <Copy className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {/* QR Code Container */}
          <div className="w-56 h-56 bg-white p-3 rounded-2xl flex items-center justify-center shadow-2xl relative">
            <img
              src={qrImageUrl}
              alt="Seal QR Code"
              className="w-full h-full object-contain"
            />
            <div className="absolute inset-0 border border-slate-200/50 rounded-2xl pointer-events-none" />
          </div>

          <p className="text-[11px] text-slate-500 text-center mt-4 max-w-[280px]">
            Hướng camera điện thoại để quét thử mã QR ở trên hoặc bấm nút sao chép để dán vào app bảo vệ.
          </p>

        </div>

      </div>

      <footer className="mt-8 text-xs text-slate-600 font-mono">
        CWMS Port Terminal Authority
      </footer>
    </div>
  );
}
