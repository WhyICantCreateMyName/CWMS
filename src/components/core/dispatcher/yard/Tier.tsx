import Slot from "./Slot";

export default function TierView({ tier, rows, bays, slotMap, warningMap, inventories, setBillingLedgerId, getExceptionForSlot }: any) {
    return (
        <div className="relative">
            <div className="absolute -left-12 top-1/2 -translate-y-1/2 -rotate-90 origin-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] whitespace-nowrap bg-gray-50 dark:bg-gray-800 px-3 py-1 rounded-full border border-gray-100 dark:border-gray-700 shadow-sm">
                    Tầng {tier}
                </span>
            </div>

            <div className="flex-1 flex flex-col gap-1.5">
                <div className="flex ml-8 gap-1">
                    {bays.map((bay: number) => (
                        <div key={bay} className="flex-1 text-[9px] font-bold text-gray-300 text-center">
                            B{bay < 10 ? `0${bay}` : bay}
                        </div>
                    ))}
                </div>

                {rows.map((row: number) => (
                    <div key={row} className="flex items-center gap-1">
                        <div className="w-8 text-[10px] font-black text-gray-300 text-right pr-2">
                            R{row}
                        </div>

                        <div className="flex-1 flex gap-1">
                            {bays.map((bay: number) => (
                                <Slot
                                    key={`${bay}-${row}-${tier}`}
                                    bay={bay}
                                    row={row}
                                    tier={tier}
                                    exception={getExceptionForSlot(bay, row, tier)}
                                    slotData={slotMap.get(`${bay}-${row}-${tier}`)}
                                    warningInfo={slotMap.get(`${bay}-${row}-${tier}`)?.isoCode ? warningMap.get(slotMap.get(`${bay}-${row}-${tier}`).isoCode) : null}
                                    inventories={inventories}
                                    setBillingLedgerId={setBillingLedgerId}
                                />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}