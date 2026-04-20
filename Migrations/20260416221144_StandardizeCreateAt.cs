using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class StandardizeCreateAt : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "created_at",
                table: "invoices");

            migrationBuilder.DropColumn(
                name: "created_at",
                table: "contracts");

            migrationBuilder.AddColumn<DateTime>(
                name: "create_at",
                table: "vehicles",
                type: "timestamp with time zone",
                nullable: false,
                defaultValueSql: "now()");

            migrationBuilder.AddColumn<DateTime>(
                name: "create_at",
                table: "job_orders",
                type: "timestamp with time zone",
                nullable: false,
                defaultValueSql: "now()");

            migrationBuilder.AddColumn<DateTime>(
                name: "create_at",
                table: "invoices",
                type: "timestamp with time zone",
                nullable: true,
                defaultValueSql: "now()");

            migrationBuilder.AddColumn<DateTime>(
                name: "create_at",
                table: "contracts",
                type: "timestamp with time zone",
                nullable: true,
                defaultValueSql: "now()");

            migrationBuilder.AddColumn<DateTime>(
                name: "create_at",
                table: "containers",
                type: "timestamp with time zone",
                nullable: false,
                defaultValueSql: "now()");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "create_at",
                table: "vehicles");

            migrationBuilder.DropColumn(
                name: "create_at",
                table: "job_orders");

            migrationBuilder.DropColumn(
                name: "create_at",
                table: "invoices");

            migrationBuilder.DropColumn(
                name: "create_at",
                table: "contracts");

            migrationBuilder.DropColumn(
                name: "create_at",
                table: "containers");

            migrationBuilder.AddColumn<DateTime>(
                name: "created_at",
                table: "invoices",
                type: "timestamp with time zone",
                nullable: true,
                defaultValueSql: "CURRENT_TIMESTAMP");

            migrationBuilder.AddColumn<DateTime>(
                name: "created_at",
                table: "contracts",
                type: "timestamp with time zone",
                nullable: true,
                defaultValueSql: "CURRENT_TIMESTAMP");
        }
    }
}
