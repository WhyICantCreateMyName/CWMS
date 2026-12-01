export interface TypeSpecs {
    description: string;
    isReefer: boolean;
    category: string;
}

export interface ContainerSpecs {
    sizeTypeCode: string;
    lengthFt: number;
    heightFt: number;
    description: string;
    isReefer: boolean;
    category: string;
    teuFactor: number;
}

export const LENGTH_MAP: Record<string, number> = {
    '2': 20,
    '3': 30,
    '4': 40,
    'L': 45,
    'M': 48
};

export const HEIGHT_MAP: Record<string, number> = {
    '0': 8.0,
    '2': 8.5,
    '4': 9.0,
    '5': 9.5, // High Cube
    '6': 9.6, // > 9.5m
    '8': 4.25, // Half height
    '9': 4.0 // <= 4m
};

export const TYPE_MAP: Record<string, TypeSpecs> = {
    // General Purpose (Hàng khô thường)
    "G0": { description: "General Purpose (Mở 1 hoặc cả 2 đầu)", isReefer: false, category: "Dry" },
    "G1": { description: "General Purpose (Thông gió thụ động)", isReefer: false, category: "Dry" },
    "G2": { description: "General Purpose (Mở 1 hoặc cả 2 đầu + thông gió)", isReefer: false, category: "Dry" },
    "G3": { description: "General Purpose (Mở 1 hoặc cả 2 đầu, thông gió, test 1)", isReefer: false, category: "Dry" },
    "HC": { description: "High Cube (Container khô cao)", isReefer: false, category: "Dry" },

    // Refrigerated / Thermal (Hàng lạnh / Cách nhiệt)
    "R0": { description: "Refrigerated (Lạnh cơ khí)", isReefer: true, category: "Reefer" },
    "R1": { description: "Refrigerated & Heated (Lạnh & Nóng cơ khí)", isReefer: true, category: "Reefer" },
    "R2": { description: "Refrigerated & Heated (Tự cấp nguồn)", isReefer: true, category: "Reefer" },
    "R3": { description: "Refrigerated & Heated (Tự cấp nguồn)", isReefer: true, category: "Reefer" },
    "H0": { description: "Refrigerated/Thermal (Thiết bị tháo rời)", isReefer: true, category: "Thermal" },
    "H1": { description: "Refrigerated/Thermal (Thụ động)", isReefer: true, category: "Thermal" },
    "H2": { description: "Refrigerated/Thermal (Thụ động)", isReefer: true, category: "Thermal" },

    // Open Top (Hở nóc)
    "U0": { description: "Open Top (Mở 1 hoặc cả 2 đầu)", isReefer: false, category: "OpenTop" },
    "U1": { description: "Open Top (Mở 1 hoặc cả 2 đầu + mái tháo rời)", isReefer: false, category: "OpenTop" },
    "U2": { description: "Open Top (Mở 1 hoặc cả 2 đầu + mái cứng)", isReefer: false, category: "OpenTop" },

    // Platform / Flat Rack (Phẳng / Không vách)
    "P0": { description: "Platform (Phẳng)", isReefer: false, category: "FlatRack" },
    "P1": { description: "Flat Rack (2 đầu cố định)", isReefer: false, category: "FlatRack" },
    "P2": { description: "Flat Rack (Cột cố định)", isReefer: false, category: "FlatRack" },
    "P3": { description: "Flat Rack (2 đầu gập gọn)", isReefer: false, category: "FlatRack" },
    "P4": { description: "Flat Rack (Cột gập gọn)", isReefer: false, category: "FlatRack" },

    // Tank (Bồn)
    "T0": { description: "Tank (Chất lỏng không nguy hiểm)", isReefer: false, category: "Tank" },
    "T1": { description: "Tank (Chất lỏng không nguy hiểm)", isReefer: false, category: "Tank" },
    "T2": { description: "Tank (Chất lỏng không nguy hiểm)", isReefer: false, category: "Tank" },
    "T3": { description: "Tank (Chất lỏng nguy hiểm)", isReefer: false, category: "Tank" },
    "T4": { description: "Tank (Chất lỏng nguy hiểm)", isReefer: false, category: "Tank" },
    "T5": { description: "Tank (Chất lỏng nguy hiểm)", isReefer: false, category: "Tank" },
    "T6": { description: "Tank (Chất lỏng nguy hiểm)", isReefer: false, category: "Tank" },
    "T7": { description: "Tank (Chất khí)", isReefer: false, category: "Tank" },
    "T8": { description: "Tank (Chất khí)", isReefer: false, category: "Tank" },

    // Dry Bulk (Hàng rời)
    "S0": { description: "Dry Bulk (Hàng khô rời)", isReefer: false, category: "Bulk" },
    "S1": { description: "Dry Bulk (Hàng khô rời)", isReefer: false, category: "Bulk" },
    "S2": { description: "Dry Bulk (Hàng khô rời)", isReefer: false, category: "Bulk" },

    // Ventilated (Thông gió chủ động)
    "V0": { description: "Ventilated (Thông gió không cơ khí)", isReefer: false, category: "Ventilated" },
    "V2": { description: "Ventilated (Thông gió cơ khí)", isReefer: false, category: "Ventilated" }
};

export function parseIsoSizeType(sizeTypeCode: string): ContainerSpecs | null {
    if (!sizeTypeCode || sizeTypeCode.length !== 4) {
        return null;
    }

    const lengthChar = sizeTypeCode[0].toUpperCase();
    const heightChar = sizeTypeCode[1].toUpperCase();
    const typeStr = sizeTypeCode.substring(2, 4).toUpperCase();

    const lengthFt = LENGTH_MAP[lengthChar];
    let heightFt = HEIGHT_MAP[heightChar];
    const typeSpecs = TYPE_MAP[typeStr];

    // Nếu là mã High Cube (HC) thì mặc định cao 9.5ft
    if (typeStr === "HC") {
        heightFt = 9.5;
    }

    if (lengthFt === undefined || heightFt === undefined || typeSpecs === undefined) {
        return null;
    }

    return {
        sizeTypeCode: sizeTypeCode.toUpperCase(),
        lengthFt,
        heightFt,
        description: typeSpecs.description,
        isReefer: typeSpecs.isReefer,
        category: typeSpecs.category,
        teuFactor: lengthFt >= 40 ? 2.0 : 1.0
    };
}
