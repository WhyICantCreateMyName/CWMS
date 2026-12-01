using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class CleanVehicleModel : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Không có thay đổi schema — migration này chỉ đồng bộ EF model snapshot.
            // DriverId trên vehicles và VehicleId/FK trên job_orders đã được
            // xóa trong RefactorDriversTable migration trước đó.
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Nothing to rollback
        }
    }
}
