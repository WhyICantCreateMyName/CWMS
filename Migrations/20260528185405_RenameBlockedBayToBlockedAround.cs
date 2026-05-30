using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class RenameBlockedBayToBlockedAround : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "blocked_bay",
                table: "inventory_ledger");

            migrationBuilder.AddColumn<bool>(
                name: "blocked_around",
                table: "inventory_ledger",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "blocked_around",
                table: "inventory_ledger");

            migrationBuilder.AddColumn<int>(
                name: "blocked_bay",
                table: "inventory_ledger",
                type: "integer",
                nullable: true);
        }
    }
}
