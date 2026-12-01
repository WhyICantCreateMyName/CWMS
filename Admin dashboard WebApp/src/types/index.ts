export * as CargoTypeInterface from './cargoType';
export * as RoleInterface from './role';
export * as UserInterface from './user';
export * as CustomerInterface from './customer';
export * as ContainerInterface from './container';
export * as VehicleInterface from './vehicle';
export * as ContractInterface from './contract';
export * as YardInterface from './yard';
export * as BlockInterface from './block';
export * as BlockOccupancyInterface from './blockOccupancy';
export * as InventoryLedgerInterface from './inventoryLedger';
export * as JobOrderInterface from './jobOrder';
export * as InvoiceLineInterface from './invoiceLine';
export * as InvoiceInterface from './invoice';
export * as IotDeviceInterface from './iot-device';

export interface QueryParams {
    page?: number;
    limit?: number;
    keyword?: string;
    status?: string;
}

export interface PaginationResponse<T> {
    data: T[];
    limit: number;
    page: number;
    total: number;
}

export type UUID = `${string}-${string}-${string}-${string}-${string}`;