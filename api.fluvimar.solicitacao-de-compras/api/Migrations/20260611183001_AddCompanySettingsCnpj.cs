using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PurchaseRequestApi.Migrations
{
    /// <inheritdoc />
    public partial class AddCompanySettingsCnpj : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Cnpj",
                table: "CompanySettings",
                type: "character varying(18)",
                maxLength: 18,
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Cnpj",
                table: "CompanySettings");
        }
    }
}
