export interface IotDevice {
    macAddress: string;
    deviceName?: string;
    status: "AVAILABLE" | "IN_USE" | "MAINTENANCE" | "LOST";
    lastSeen?: string;
    containerIsoCode?: string;
}

export interface CreateIotDevice {
    macAddress: string;
    deviceName?: string;
}

export interface UpdateIotDevice {
    deviceName?: string;
    status?: "AVAILABLE" | "IN_USE" | "MAINTENANCE" | "LOST";
    containerIsoCode?: string;
}

export interface PairIotDevice {
    macAddress: string;
    containerIsoCode?: string;
}

export interface IotDeviceStatus {
    macAddress: string;
    containerIsoCode: string;
    ledgerId?: string;
    temperature?: number;
    humidity?: number;
    timestamp?: string;
    isWarning: boolean;
    warningMessage: string;
    blockId?: string;
    yardId?: string;
    blockName?: string;
    occupiedPos?: string;
    threshold?: {
        type: string;
        minTemperature?: number;
        maxTemperature?: number;
        minHumidity?: number;
        maxHumidity?: number;
    };
}

