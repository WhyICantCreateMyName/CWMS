using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class RefactorDriversTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "job_orders_driver_id_fkey",
                table: "job_orders");

            migrationBuilder.DropForeignKey(
                name: "fk_vehicles_driver",
                table: "vehicles");

            migrationBuilder.DropIndex(
                name: "IX_vehicles_driver_id",
                table: "vehicles");

            migrationBuilder.DropColumn(
                name: "is_internal",
                table: "vehicles");

            migrationBuilder.RenameColumn(
                name: "driver_id",
                table: "vehicles",
                newName: "DriverId");

            migrationBuilder.CreateTable(
                name: "drivers",
                columns: table => new
                {
                    driver_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    is_internal = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    full_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    phone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    license_plate = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    id_number = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    vehicle_id = table.Column<int>(type: "integer", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("drivers_pkey", x => x.driver_id);
                    table.ForeignKey(
                        name: "drivers_user_id_fkey",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "user_id");
                    table.ForeignKey(
                        name: "drivers_vehicle_id_fkey",
                        column: x => x.vehicle_id,
                        principalTable: "vehicles",
                        principalColumn: "vehicle_id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_drivers_user_id",
                table: "drivers",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_drivers_vehicle_id",
                table: "drivers",
                column: "vehicle_id",
                unique: true);

            // ── DATA MIGRATION ────────────────────────────────────────────────────
            // Bước 1: Tạo bản ghi drivers cho mỗi user là tài xế nội bộ đang có trong job_orders
            //         (is_internal=true, user_id = user gốc)
            migrationBuilder.Sql(@"
                INSERT INTO drivers (driver_id, is_internal, user_id, created_at)
                SELECT gen_random_uuid(), true, DISTINCT_DRIVERS.user_id, now()
                FROM (
                    SELECT DISTINCT driver_id AS user_id
                    FROM job_orders
                    WHERE driver_id IS NOT NULL
                ) AS DISTINCT_DRIVERS
                ON CONFLICT DO NOTHING;
            ");

            // Bước 2: Cập nhật job_orders.driver_id → drivers.driver_id (thay vì → users.user_id)
            migrationBuilder.Sql(@"
                UPDATE job_orders jo
                SET driver_id = d.driver_id
                FROM drivers d
                WHERE d.user_id = jo.driver_id
                  AND jo.driver_id IS NOT NULL;
            ");

            // Bước 3: Gán vehicles cho driver records theo vehicles.DriverId cũ
            //         (vehicles.DriverId hiện là user_id cũ, cần map sang driver_id)
            migrationBuilder.Sql(@"
                UPDATE drivers d
                SET vehicle_id = v.vehicle_id
                FROM vehicles v
                WHERE v.""DriverId"" = d.user_id
                  AND v.""DriverId"" IS NOT NULL;
            ");

            // Bước 4: Thêm FK job_orders → drivers SAU KHI data đã được migrate
            migrationBuilder.AddForeignKey(
                name: "job_orders_driver_id_fkey",
                table: "job_orders",
                column: "driver_id",
                principalTable: "drivers",
                principalColumn: "driver_id");

            // Bước 5: Xóa cột DriverId cũ khỏi vehicles (không còn dùng)
            migrationBuilder.DropColumn(name: "DriverId", table: "vehicles");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "job_orders_driver_id_fkey",
                table: "job_orders");

            migrationBuilder.DropTable(
                name: "drivers");

            migrationBuilder.RenameColumn(
                name: "DriverId",
                table: "vehicles",
                newName: "driver_id");

            migrationBuilder.AddColumn<bool>(
                name: "is_internal",
                table: "vehicles",
                type: "boolean",
                nullable: true,
                defaultValue: true);

            migrationBuilder.CreateIndex(
                name: "IX_vehicles_driver_id",
                table: "vehicles",
                column: "driver_id",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "job_orders_driver_id_fkey",
                table: "job_orders",
                column: "driver_id",
                principalTable: "users",
                principalColumn: "user_id");

            migrationBuilder.AddForeignKey(
                name: "fk_vehicles_driver",
                table: "vehicles",
                column: "driver_id",
                principalTable: "users",
                principalColumn: "user_id");
        }
    }
}
