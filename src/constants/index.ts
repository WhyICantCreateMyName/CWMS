export default {
    url: {
        api: {
            core: {
                local: "https://localhost:7264",
                production: "https://robert-leafiest-kristen.ngrok-free.dev",
            }
        }
    },
    routes: {
        signIn: "/signin",
        cargoType: "/cargo-type",
        container: "/container",
        customer: "/customer",
        vehicle: "/vehicle",
        user: "/user",
        yard: "/yard",
        profile: "/profile",
        block: (yardId: string) => `/yard/${yardId}/block`,
        dispatcher: {
            dashboard: "/dispatcher",
            jobOrder: "/dispatcher/job-order",
            yard: "/dispatcher/yard",
            contract: "/dispatcher/contract",
            contractCreate: "/dispatcher/contract/create",
            customer: "/dispatcher/customer",
        }
    },
    limit: 10
}