using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PurchaseRequestApi.Migrations
{
    /// <inheritdoc />
    public partial class AddPurchaseRequestDescriptionAndRecusado : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Description",
                table: "PurchaseRequests",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Description",
                table: "PurchaseRequests");
        }
    }
}
