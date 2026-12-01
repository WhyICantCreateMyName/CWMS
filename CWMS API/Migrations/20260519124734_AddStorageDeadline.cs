using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class AddStorageDeadline : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "status",
                table: "job_orders",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true,
                defaultValueSql: "'PENDING'::character varying",
                oldClrType: typeof(string),
                oldType: "character varying(30)",
                oldMaxLength: 30,
                oldNullable: true,
                oldDefaultValueSql: "'Pending'::character varying");

            migrationBuilder.AddColumn<DateTime>(
                name: "storage_deadline",
                table: "job_orders",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "status",
                table: "invoices",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true,
                defaultValueSql: "'DRAFT'::character varying",
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20,
                oldNullable: true,
                oldDefaultValueSql: "'Draft'::character varying");

            migrationBuilder.AddColumn<DateTime>(
                name: "storage_deadline",
                table: "inventory_ledger",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "storage_deadline",
                table: "job_orders");

            migrationBuilder.DropColumn(
                name: "storage_deadline",
                table: "inventory_ledger");

            migrationBuilder.AlterColumn<string>(
                name: "status",
                table: "job_orders",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true,
                defaultValueSql: "'Pending'::character varying",
                oldClrType: typeof(string),
                oldType: "character varying(30)",
                oldMaxLength: 30,
                oldNullable: true,
                oldDefaultValueSql: "'PENDING'::character varying");

            migrationBuilder.AlterColumn<string>(
                name: "status",
                table: "invoices",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true,
                defaultValueSql: "'Draft'::character varying",
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20,
                oldNullable: true,
                oldDefaultValueSql: "'DRAFT'::character varying");
        }
    }
}
