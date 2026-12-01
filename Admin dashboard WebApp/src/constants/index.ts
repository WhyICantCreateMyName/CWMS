export default {
    url: {
        api: {
            core: {
                local: "https://localhost:7264",
                production: "https://api.thanhcanghaiphong.online",
            }
        }
    },
    routes: {
        signIn: "/signin",
        cargoType: "/cargo-type",
        container: "/container",
        customer: "/customer",
        vehicle: "/vehicle",
        iotDevice: "/iot-device",
        user: "/user",
        yard: "/yard",
        yardMap: "/yard-map",
        profile: "/profile",
        revenueStatistics: "/revenue-statistics",
        block: (yardId: string) => `/yard/${yardId}/block`,
        dispatcher: {
            dashboard: "/dispatcher",
            jobOrder: "/dispatcher/job-order",
            yard: "/dispatcher/yard",
            yardMap: "/dispatcher/yard/map",
            contract: "/dispatcher/contract",
            contractCreate: "/dispatcher/contract/create",
            customer: "/dispatcher/customer",
            inventory: "/dispatcher/inventory",
        }
    },
    limit: 10
}