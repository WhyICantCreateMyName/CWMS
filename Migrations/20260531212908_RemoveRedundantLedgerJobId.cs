using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class RemoveRedundantLedgerJobId : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER TABLE IF EXISTS inventory_ledger DROP COLUMN IF EXISTS job_id;");
            migrationBuilder.Sql("ALTER TABLE IF EXISTS inventory_ledger_details DROP COLUMN IF EXISTS \"BlockId1\";");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "BlockId1",
                table: "inventory_ledger_details",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "job_id",
                table: "inventory_ledger",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_details_BlockId1",
                table: "inventory_ledger_details",
                column: "BlockId1");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_job_id",
                table: "inventory_ledger",
                column: "job_id");

            migrationBuilder.AddForeignKey(
                name: "inventory_ledger_job_id_fkey",
                table: "inventory_ledger",
                column: "job_id",
                principalTable: "job_orders",
                principalColumn: "job_id");

            migrationBuilder.AddForeignKey(
                name: "FK_inventory_ledger_details_blocks_BlockId1",
                table: "inventory_ledger_details",
                column: "BlockId1",
                principalTable: "blocks",
                principalColumn: "block_id");
        }
    }
}
