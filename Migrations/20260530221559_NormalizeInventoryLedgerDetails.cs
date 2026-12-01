using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class NormalizeInventoryLedgerDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "inventory_ledger_block_id_fkey",
                table: "inventory_ledger");

            migrationBuilder.DropForeignKey(
                name: "inventory_ledger_yard_id_fkey",
                table: "inventory_ledger");

            migrationBuilder.DropIndex(
                name: "IX_inventory_ledger_block_id",
                table: "inventory_ledger");

            migrationBuilder.DropIndex(
                name: "IX_inventory_ledger_yard_id",
                table: "inventory_ledger");

            migrationBuilder.DropColumn(
                name: "block_id",
                table: "inventory_ledger");

            migrationBuilder.DropColumn(
                name: "blocked_around",
                table: "inventory_ledger");

            migrationBuilder.DropColumn(
                name: "occupied_pos",
                table: "inventory_ledger");

            migrationBuilder.DropColumn(
                name: "yard_id",
                table: "inventory_ledger");

            migrationBuilder.CreateTable(
                name: "inventory_ledger_details",
                columns: table => new
                {
                    detail_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    ledger_id = table.Column<Guid>(type: "uuid", nullable: false),
                    block_id = table.Column<int>(type: "integer", nullable: false),
                    yard_id = table.Column<int>(type: "integer", nullable: true),
                    occupied_pos = table.Column<string>(type: "jsonb", nullable: true),
                    blocked_around = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    job_id = table.Column<Guid>(type: "uuid", nullable: true),
                    start_time = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "timezone('utc', now())"),
                    end_time = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false, defaultValueSql: "'ACTIVE'::character varying"),
                    BlockId1 = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("inventory_ledger_details_pkey", x => x.detail_id);
                    table.ForeignKey(
                        name: "FK_inventory_ledger_details_blocks_BlockId1",
                        column: x => x.BlockId1,
                        principalTable: "blocks",
                        principalColumn: "block_id");
                    table.ForeignKey(
                        name: "inventory_ledger_details_block_id_fkey",
                        column: x => x.block_id,
                        principalTable: "blocks",
                        principalColumn: "block_id");
                    table.ForeignKey(
                        name: "inventory_ledger_details_job_id_fkey",
                        column: x => x.job_id,
                        principalTable: "job_orders",
                        principalColumn: "job_id");
                    table.ForeignKey(
                        name: "inventory_ledger_details_ledger_id_fkey",
                        column: x => x.ledger_id,
                        principalTable: "inventory_ledger",
                        principalColumn: "ledger_id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "inventory_ledger_details_yard_id_fkey",
                        column: x => x.yard_id,
                        principalTable: "yards",
                        principalColumn: "yard_id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_details_block_id",
                table: "inventory_ledger_details",
                column: "block_id");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_details_BlockId1",
                table: "inventory_ledger_details",
                column: "BlockId1");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_details_job_id",
                table: "inventory_ledger_details",
                column: "job_id");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_details_ledger_id",
                table: "inventory_ledger_details",
                column: "ledger_id");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_details_yard_id",
                table: "inventory_ledger_details",
                column: "yard_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "inventory_ledger_details");

            migrationBuilder.AddColumn<int>(
                name: "block_id",
                table: "inventory_ledger",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<bool>(
                name: "blocked_around",
                table: "inventory_ledger",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "occupied_pos",
                table: "inventory_ledger",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "yard_id",
                table: "inventory_ledger",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_block_id",
                table: "inventory_ledger",
                column: "block_id");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_yard_id",
                table: "inventory_ledger",
                column: "yard_id");

            migrationBuilder.AddForeignKey(
                name: "inventory_ledger_block_id_fkey",
                table: "inventory_ledger",
                column: "block_id",
                principalTable: "blocks",
                principalColumn: "block_id");

            migrationBuilder.AddForeignKey(
                name: "inventory_ledger_yard_id_fkey",
                table: "inventory_ledger",
                column: "yard_id",
                principalTable: "yards",
                principalColumn: "yard_id");
        }
    }
}
