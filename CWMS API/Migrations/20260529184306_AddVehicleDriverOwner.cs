using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class AddVehicleDriverOwner : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "driver_id",
                table: "vehicles",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_vehicles_driver_id",
                table: "vehicles",
                column: "driver_id",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "fk_vehicles_driver",
                table: "vehicles",
                column: "driver_id",
                principalTable: "users",
                principalColumn: "user_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_vehicles_driver",
                table: "vehicles");

            migrationBuilder.DropIndex(
                name: "IX_vehicles_driver_id",
                table: "vehicles");

            migrationBuilder.DropColumn(
                name: "driver_id",
                table: "vehicles");
        }
    }
}
