using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class SimplifyDriverModel : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Xóa license_class khỏi bảng users (không còn dùng, driver info ở bảng drivers)
            migrationBuilder.DropColumn(
                name: "license_class",
                table: "users");

            // Xóa license_plate khỏi bảng drivers (biển số xe lưu ở vehicles)
            migrationBuilder.DropColumn(
                name: "license_plate",
                table: "drivers");

            // vehicle_id trên job_orders đã bị xóa trong RefactorDriversTable migration
            // (via DropColumn DriverId → cột vehicle_id không tồn tại nữa)
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "license_class",
                table: "users",
                type: "character varying(10)",
                maxLength: 10,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "license_plate",
                table: "drivers",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);
        }
    }
}
