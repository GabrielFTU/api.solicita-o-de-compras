using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PurchaseRequestApi.Migrations
{
    /// <inheritdoc />
    public partial class AddPurchaseItemPosition : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Position",
                table: "PurchaseItems",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Itens existentes não tinham ordem própria (dependiam da ordem física
            // do Postgres, que não é garantida entre leituras). Aqui damos a eles
            // uma ordem estável baseada na ordem atual de armazenamento, para não
            // deixar tudo com Position = 0 (que voltaria a ser ambíguo entre itens
            // da mesma solicitação).
            migrationBuilder.Sql("""
                UPDATE "PurchaseItems" AS pi
                SET "Position" = ranked.rn
                FROM (
                    SELECT "Id", ROW_NUMBER() OVER (PARTITION BY "PurchaseRequestId" ORDER BY ctid) - 1 AS rn
                    FROM "PurchaseItems"
                ) AS ranked
                WHERE pi."Id" = ranked."Id";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Position",
                table: "PurchaseItems");
        }
    }
}
