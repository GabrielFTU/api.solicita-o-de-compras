using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PurchaseRequestApi.Migrations
{
    /// <inheritdoc />
    public partial class AddFuncaoDefinitions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "FuncaoId",
                table: "Users",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "FuncaoDefinitions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    PermissionsJson = table.Column<string>(type: "text", nullable: false, defaultValue: "[]"),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FuncaoDefinitions", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Users_FuncaoId",
                table: "Users",
                column: "FuncaoId");

            migrationBuilder.CreateIndex(
                name: "IX_FuncaoDefinitions_Name",
                table: "FuncaoDefinitions",
                column: "Name",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Users_FuncaoDefinitions_FuncaoId",
                table: "Users",
                column: "FuncaoId",
                principalTable: "FuncaoDefinitions",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Users_FuncaoDefinitions_FuncaoId",
                table: "Users");

            migrationBuilder.DropTable(
                name: "FuncaoDefinitions");

            migrationBuilder.DropIndex(
                name: "IX_Users_FuncaoId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "FuncaoId",
                table: "Users");
        }
    }
}
