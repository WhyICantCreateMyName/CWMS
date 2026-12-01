import Slot from "./Slot";

interface TierViewProps {
    tier: number;
    rows: number[];
    bays: number[];
    slotMap: Map<string, any>;
    warningMap: Map<string, any>;
    inventories: any[];
    setBillingLedgerId: (id: string | null) => void;
    getExceptionForSlot: (b: number, r: number, t: number) => any;
    /** If true, apply ISO 9711 odd/even bay merging for 40ft containers */
    isMixedTeuBlock: boolean;
}

/**
 * For a 1-TEU preferred block (isMixedTeuBlock=true):
 *   - Only odd bays (1,3,5,...) are physical slots.
 *   - Even bays (4k+2: 2,6,10,...) represent a 40ft/45ft container spanning the two adjacent odd bays.
 *   - Even bays (4k: 4,8,12,...) are virtual boundaries, not rendered.
 *
 * When a 40ft container exists at even bay `e`, we merge odd bay `e-1` and `e+1` into one double-width cell.
 */
export default function TierView({
    tier, rows, bays, slotMap, warningMap, inventories,
    setBillingLedgerId, getExceptionForSlot, isMixedTeuBlock
}: TierViewProps) {

    if (!isMixedTeuBlock) {
        // Standard block: render all bays uniformly
        return (
            <div className="relative">
                <div className="absolute -left-12 top-1/2 -translate-y-1/2 -rotate-90 origin-center">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] whitespace-nowrap bg-gray-50 dark:bg-gray-800 px-3 py-1 rounded-full border border-gray-100 dark:border-gray-700 shadow-sm">
                        Tầng {tier}
                    </span>
                </div>
                <div className="flex-1 flex flex-col gap-1.5">
                    <div className="flex ml-8 gap-1">
                        {bays.map((bay) => (
                            <div key={bay} className="flex-1 text-[9px] font-bold text-gray-300 text-center">
                                B{bay < 10 ? `0${bay}` : bay}
                            </div>
                        ))}
                    </div>
                    {rows.map((row) => (
                        <div key={row} className="flex items-center gap-1">
                            <div className="w-8 text-[10px] font-black text-gray-300 text-right pr-2">R{row}</div>
                            <div className="flex-1 flex gap-1">
                                {bays.map((bay) => {
                                    const slotData = slotMap.get(`${bay}-${row}-${tier}`);
                                    return (
                                        <div key={bay} className="flex-1">
                                            <Slot
                                                bay={bay} row={row} tier={tier}
                                                exception={getExceptionForSlot(bay, row, tier)}
                                                slotData={slotData}
                                                warningInfo={slotData?.isoCode ? warningMap.get(slotData.isoCode) : null}
                                                inventories={inventories}
                                                setBillingLedgerId={setBillingLedgerId}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // --- ISO 9711 mixed-TEU block rendering ---
    // Only odd bays are physical. Even bays (4k+2) can hold 40ft (spans 2 odd bays).
    const oddBays = bays.filter(b => b % 2 === 1);

    /**
     * Build column descriptors for a given row:
     *   - If odd bay `b` AND odd bay `b+2` together have a 40ft at even bay `b+1`:
     *       → merge them into a single double-width cell (40ft)
     *   - Otherwise: single 20ft cell for the odd bay
     */
    function buildColumns(row: number): Array<{
        key: string;
        is40ft: boolean;
        bay: number;        // system bay (even for 40ft, odd for 20ft)
        oddBayLeft: number; // for 40ft: left physical odd bay
        oddBayRight: number;// for 40ft: right physical odd bay
    }> {
        const cols: Array<{
            key: string; is40ft: boolean; bay: number; oddBayLeft: number; oddBayRight: number;
        }> = [];

        let i = 0;
        while (i < oddBays.length) {
            const leftOdd = oddBays[i];
            const evenBay = leftOdd + 1;                   // candidate 40ft bay
            const rightOdd = leftOdd + 2;                  // next odd bay

            const has40ft =
                evenBay % 4 === 2 &&                       // must be 4k+2 format
                oddBays.includes(rightOdd) &&              // right neighbor exists
                !!slotMap.get(`${evenBay}-${row}-${tier}`); // 40ft container present

            if (has40ft) {
                cols.push({ key: `${evenBay}-${row}-${tier}`, is40ft: true, bay: evenBay, oddBayLeft: leftOdd, oddBayRight: rightOdd });
                i += 2; // skip both leftOdd and rightOdd
            } else {
                cols.push({ key: `${leftOdd}-${row}-${tier}`, is40ft: false, bay: leftOdd, oddBayLeft: leftOdd, oddBayRight: leftOdd });
                i += 1;
            }
        }
        return cols;
    }

    // Build header labels based on row=1 structure (or compute statically from oddBays)
    // We show the merged header independently based on which 40ft slots actually exist in ANY row
    const headerCols = (() => {
        // Check across all rows whether any row has a 40ft at that even bay
        const mergedEvenBays = new Set<number>();
        rows.forEach(row => {
            oddBays.forEach((leftOdd) => {
                const evenBay = leftOdd + 1;
                if (evenBay % 4 === 2 && slotMap.get(`${evenBay}-${row}-${tier}`)) {
                    mergedEvenBays.add(evenBay);
                }
            });
        });

        const headers: Array<{ key: string; label: string; is40ft: boolean; width: "flex-1" | "flex-[2]" }> = [];
        let i = 0;
        while (i < oddBays.length) {
            const leftOdd = oddBays[i];
            const evenBay = leftOdd + 1;
            const rightOdd = leftOdd + 2;
            if (evenBay % 4 === 2 && oddBays.includes(rightOdd) && mergedEvenBays.has(evenBay)) {
                headers.push({
                    key: `hdr-${evenBay}`,
                    label: `B${leftOdd < 10 ? `0${leftOdd}` : leftOdd}·B${rightOdd < 10 ? `0${rightOdd}` : rightOdd}`,
                    is40ft: true,
                    width: "flex-[2]",
                });
                i += 2;
            } else {
                headers.push({
                    key: `hdr-${leftOdd}`,
                    label: `B${leftOdd < 10 ? `0${leftOdd}` : leftOdd}`,
                    is40ft: false,
                    width: "flex-1",
                });
                i += 1;
            }
        }
        return headers;
    })();

    return (
        <div className="relative">
            <div className="absolute -left-12 top-1/2 -translate-y-1/2 -rotate-90 origin-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] whitespace-nowrap bg-gray-50 dark:bg-gray-800 px-3 py-1 rounded-full border border-gray-100 dark:border-gray-700 shadow-sm">
                    Tầng {tier}
                </span>
            </div>

            <div className="flex-1 flex flex-col gap-1.5">
                {/* Bay header row */}
                <div className="flex ml-8 gap-1">
                    {headerCols.map((h) => (
                        <div key={h.key} className={`${h.width} text-center leading-tight`}>
                            {h.is40ft ? (
                                <span className="text-[8px] font-black text-brand-400 whitespace-nowrap">{h.label}</span>
                            ) : (
                                <span className="text-[9px] font-bold text-gray-300">{h.label}</span>
                            )}
                        </div>
                    ))}
                </div>

                {/* Data rows */}
                {rows.map((row) => {
                    const cols = buildColumns(row);
                    return (
                        <div key={row} className="flex items-center gap-1">
                            <div className="w-8 text-[10px] font-black text-gray-300 text-right pr-2">R{row}</div>
                            <div className="flex-1 flex gap-1">
                                {cols.map((col) => {
                                    const slotData = slotMap.get(`${col.bay}-${row}-${tier}`);
                                    const isoCode = slotData?.isoCode;
                                    return (
                                        <div key={col.key} className={col.is40ft ? "flex-[2]" : "flex-1"}>
                                            <Slot
                                                bay={col.bay}
                                                row={row}
                                                tier={tier}
                                                exception={getExceptionForSlot(col.bay, row, tier)}
                                                slotData={slotData}
                                                warningInfo={isoCode ? warningMap.get(isoCode) : null}
                                                inventories={inventories}
                                                setBillingLedgerId={setBillingLedgerId}
                                                is40ft={col.is40ft}
                                                oddBayLeft={col.is40ft ? col.oddBayLeft : undefined}
                                                oddBayRight={col.is40ft ? col.oddBayRight : undefined}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}