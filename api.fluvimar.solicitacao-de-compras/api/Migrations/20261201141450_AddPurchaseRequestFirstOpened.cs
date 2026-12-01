using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PurchaseRequestApi.Migrations
{
    /// <inheritdoc />
    public partial class AddPurchaseRequestFirstOpened : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "FirstOpenedAt",
                table: "PurchaseRequests",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FirstOpenedByName",
                table: "PurchaseRequests",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.Sql(
                "UPDATE \"PurchaseRequests\" SET \"FirstOpenedAt\" = \"UpdatedAt\" WHERE \"Status\" <> 'Solicitado';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FirstOpenedAt",
                table: "PurchaseRequests");

            migrationBuilder.DropColumn(
                name: "FirstOpenedByName",
                table: "PurchaseRequests");
        }
    }
}
