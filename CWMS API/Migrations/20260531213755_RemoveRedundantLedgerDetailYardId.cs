using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class RemoveRedundantLedgerDetailYardId : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER TABLE IF EXISTS inventory_ledger_details DROP COLUMN IF EXISTS yard_id;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "yard_id",
                table: "inventory_ledger_details",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_details_yard_id",
                table: "inventory_ledger_details",
                column: "yard_id");

            migrationBuilder.AddForeignKey(
                name: "inventory_ledger_details_yard_id_fkey",
                table: "inventory_ledger_details",
                column: "yard_id",
                principalTable: "yards",
                principalColumn: "yard_id");
        }
    }
}
