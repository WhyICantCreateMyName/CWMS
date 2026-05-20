using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class AddRoutingCoordinatesAndYardCoordinates : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "latitude",
                table: "yards",
                type: "numeric(10,8)",
                precision: 10,
                scale: 8,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "longitude",
                table: "yards",
                type: "numeric(11,8)",
                precision: 11,
                scale: 8,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "end_lat",
                table: "job_orders",
                type: "numeric(10,8)",
                precision: 10,
                scale: 8,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "end_lng",
                table: "job_orders",
                type: "numeric(11,8)",
                precision: 11,
                scale: 8,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "end_name",
                table: "job_orders",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "start_lat",
                table: "job_orders",
                type: "numeric(10,8)",
                precision: 10,
                scale: 8,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "start_lng",
                table: "job_orders",
                type: "numeric(11,8)",
                precision: 11,
                scale: 8,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "start_name",
                table: "job_orders",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "latitude",
                table: "yards");

            migrationBuilder.DropColumn(
                name: "longitude",
                table: "yards");

            migrationBuilder.DropColumn(
                name: "end_lat",
                table: "job_orders");

            migrationBuilder.DropColumn(
                name: "end_lng",
                table: "job_orders");

            migrationBuilder.DropColumn(
                name: "end_name",
                table: "job_orders");

            migrationBuilder.DropColumn(
                name: "start_lat",
                table: "job_orders");

            migrationBuilder.DropColumn(
                name: "start_lng",
                table: "job_orders");

            migrationBuilder.DropColumn(
                name: "start_name",
                table: "job_orders");
        }
    }
}
