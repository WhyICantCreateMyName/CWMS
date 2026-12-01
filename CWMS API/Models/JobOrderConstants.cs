namespace CWMS_API.Models
{
    public static class JobOrderStatus
    {
        public const string PENDING = "PENDING";             // Chờ nhận lệnh
        public const string IN_PROGRESS = "IN_PROGRESS";     // Đang thực hiện (Tài xế đang di chuyển)
        public const string PICKED_UP = "PICKED_UP";         // Đã lấy container (GATEIN: Tài xế tự xác nhận, GATEOUT: RTG cẩu lên xe)
        public const string GATE_CHECKED = "GATE_CHECKED";   // Đã qua cổng (Dùng cho GATEIN: Gatekeeper xác nhận -> Chạy cấp vị trí bãi)
        public const string COMPLETED = "COMPLETED";         // Đã hoàn thành (Bước cuối cùng của chuỗi hành động)
        public const string CANCELLED = "CANCELLED";         // Đã hủy
        public static readonly string[] All = { PENDING, IN_PROGRESS, PICKED_UP, GATE_CHECKED, COMPLETED, CANCELLED };

        /* 
         * STATE TRANSITION FLOW:
         * 1. GATEIN (Nhập bãi): PENDING -> IN_PROGRESS -> PICKED_UP -> GATE_CHECKED (Tại cổng, kích hoạt Slot Allocation) -> COMPLETED (Tại bãi, RTG xác nhận) -> Tài xế ký chữ ký điện tử -> END
         * 2. GATEOUT (Xuất bãi): PENDING -> IN_PROGRESS -> PICKED_UP (Tại bãi, RTG cẩu lên xe) -> GATE_CHECKED(Tại cổng) -> COMPLETED (Vận chuyển tới đích) -> Tài xế ký chữ ký điện tử -> END
         * 3. GATEOUT (Vận chuyển bên thứ 3): PENDING (KHỞI TẠO LỆNH) -> IN_PROGRESS (TÀI XẾ ĐÃ CHECKIN VÀO BÃI LẤY CONTAINER) -> PICKED_UP (Tại bãi, RTG cẩu lên xe) -> COMPLETED (Gatekeeper xác nhận ở cổng)
         * 4. REPOSITION (Block => Block): PENDING -> PICKED_UP -> IN_PROGRESS -> COMPLETED (Tại bãi, RTG xác nhận)
         * 5. REPOSITION (Di chuyển tại Block): PENDING -> COMPLETE (Trục RTG sẽ trực tiếp cẩu container sang vị trí mới tại block, không cần tài xế)
         * *Lưu ý: REPOSITION: Tự động kích hoạt nếu: 
         * ** 1 container thực hiện GATEOUT hoặc REPOSITION, mà có n Contanier đặt ở bên trên nó => kích hoạt REPOSTION (prev => prev.tier - 1) cho các container đặt bên trên
         */
    }

    public static class JobOrderType
    {
        public const string GATEIN = "GATEIN";
        public const string GATEOUT = "GATEOUT";
        public const string REPOSITION = "REPOSITION";

        public static readonly string[] All = { GATEIN, GATEOUT, REPOSITION };
    }

    public static class InventoryLedgerStatus
    {
        public const string IN_YARD = "IN_YARD";
        public const string EXPORTED = "EXPORTED";
        public const string MOVED = "MOVED";

        public static readonly string[] All = { IN_YARD, EXPORTED, MOVED };
    }

    public static class InvoiceStatus
    {
        public const string DRAFT = "DRAFT";
        public const string UNPAID = "UNPAID";
        public const string PAID = "PAID";
        public const string CANCELLED = "CANCELLED";

        public static readonly string[] All = { DRAFT, UNPAID, PAID, CANCELLED };
    }
}
