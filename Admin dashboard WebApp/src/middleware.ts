import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
    const url = request.nextUrl.clone();
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";

    // Hỗ trợ cả môi trường production thực tế và môi trường local dev giả lập
    const isPortalSubdomain = host.startsWith("portal.thanhcanghaiphong.online") || host.startsWith("portal.localhost");

    // Tên miền gốc tương ứng để điều hướng chéo
    const baseProductionDomain = "thanhcanghaiphong.online";
    const isLocalhost = host.includes("localhost");

    if (isPortalSubdomain) {
        // -------------------------------------------------------------
        // A. XỬ LÝ CHO PHÂN HỆ KHÁCH HÀNG ( portal.thanhcanghaiphong.online )
        // -------------------------------------------------------------

        // 1. Trang chủ subdomain -> Chuyển ngầm sang trang Portal Home (Giao diện giới thiệu & Header)
        if (url.pathname === "/") {
            url.pathname = "/portal/home";
            return NextResponse.rewrite(url);
        }

        // 2. Trang đăng nhập /login -> Chuyển ngầm sang trang Portal Login (Nhập OTP)
        if (url.pathname === "/login") {
            url.pathname = "/portal-login";
            return NextResponse.rewrite(url);
        }

        // 3. Trang hóa đơn /invoices -> Chuyển ngầm sang danh sách hóa đơn /portal/invoices
        if (url.pathname === "/invoices") {
            url.pathname = "/portal/invoices";
            return NextResponse.rewrite(url);
        }

        // 3.5. Trang ủy quyền /authorize -> Chuyển ngầm sang trang ủy quyền /portal/authorize
        if (url.pathname === "/authorize") {
            url.pathname = "/portal/authorize";
            return NextResponse.rewrite(url);
        }

        // 4. Dọn dẹp: Nếu truy cập các link dài nội bộ trực tiếp thì Redirect sang link rút gọn thẩm mỹ
        if (url.pathname === "/portal-login") {
            url.pathname = "/login";
            return NextResponse.redirect(url);
        }
        if (url.pathname === "/portal/invoices") {
            url.pathname = "/invoices";
            return NextResponse.redirect(url);
        }
        if (url.pathname === "/portal/authorize") {
            url.pathname = "/authorize";
            return NextResponse.redirect(url);
        }
        if (url.pathname === "/portal/home") {
            url.pathname = "/";
            return NextResponse.redirect(url);
        }

        // 5. Chặn tuyệt đối mọi trang khác của Admin (ví dụ /dashboard, /containers, /signin)
        // và đẩy về trang 404 để bảo mật phân hệ khách hàng.
        url.pathname = "/404";
        return NextResponse.rewrite(url);
    } else {
        // -------------------------------------------------------------
        // B. XỬ LÝ CHO PHÂN HỆ QUẢN TRỊ ( www.thanhcanghaiphong.online hoặc domain gốc )
        // -------------------------------------------------------------

        // Nếu người dùng cố tình truy cập link khách hàng trên domain quản trị -> Điều hướng sang subdomain portal tương ứng
        if (url.pathname === "/portal-login" || url.pathname.startsWith("/portal") || url.pathname === "/login") {
            const protocol = request.nextUrl.protocol;
            const targetHost = isLocalhost ? "portal.localhost:3000" : `portal.${baseProductionDomain}`;

            let targetPath = "/";
            if (url.pathname === "/portal-login" || url.pathname === "/login") {
                targetPath = "/login";
            } else if (url.pathname.startsWith("/portal/invoices")) {
                targetPath = "/invoices";
            } else if (url.pathname.startsWith("/portal/authorize")) {
                targetPath = "/authorize";
            }

            return NextResponse.redirect(new URL(`${protocol}//${targetHost}${targetPath}`));
        }
    }

    return NextResponse.next();
}

// Cấu hình các đường dẫn đi qua Middleware (loại bỏ files tĩnh, api, hình ảnh)
export const config = {
    matcher: [
        /*
         * Khớp tất cả các đường dẫn ngoại trừ:
         * - api (các API endpoints của Next)
         * - _next/static (các tệp tĩnh)
         * - _next/image (tối ưu hình ảnh của Next)
         * - tệp tin trong thư mục public (ví dụ: favicon.ico, logo, images)
         */
        "/((?!api|_next/static|_next/image|images|favicon.ico|.*\\.png|.*\\.svg|.*\\.jpg).*)",
    ],
};
