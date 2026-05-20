using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class AddRouteGeometryToJobOrder : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "route_geometry",
                table: "job_orders",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "route_geometry",
                table: "job_orders");
        }
    }
}
