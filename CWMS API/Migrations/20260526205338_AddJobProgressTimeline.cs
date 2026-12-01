using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class AddJobProgressTimeline : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "job_progress",
                columns: table => new
                {
                    progress_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    job_id = table.Column<Guid>(type: "uuid", nullable: false),
                    status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    completed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("job_progress_pkey", x => x.progress_id);
                    table.ForeignKey(
                        name: "job_progress_job_id_fkey",
                        column: x => x.job_id,
                        principalTable: "job_orders",
                        principalColumn: "job_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_job_progress_job_id",
                table: "job_progress",
                column: "job_id");

            migrationBuilder.Sql(@"
                INSERT INTO job_progress (progress_id, job_id, status, completed_at)
                SELECT gen_random_uuid(), job_id, COALESCE(status, 'PENDING'), COALESCE(completed_at, create_at, now())
                FROM job_orders
            ");

            migrationBuilder.DropColumn(
                name: "status",
                table: "job_orders");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "status",
                table: "job_orders",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true,
                defaultValueSql: "'PENDING'::character varying");

            migrationBuilder.Sql(@"
                UPDATE job_orders jo
                SET status = (
                    SELECT jp.status 
                    FROM job_progress jp 
                    WHERE jp.job_id = jo.job_id 
                    ORDER BY jp.completed_at DESC 
                    LIMIT 1
                )
            ");

            migrationBuilder.DropTable(
                name: "job_progress");
        }
    }
}
