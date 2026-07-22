using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PurchaseRequestApi.Migrations
{
    /// <inheritdoc />
    public partial class AddNfeRequestsModule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateSequence<int>(
                name: "NfeRequestNumberSeq");

            migrationBuilder.CreateTable(
                name: "NfeRequests",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    NfeRequestNumber = table.Column<int>(type: "integer", nullable: false, defaultValueSql: "nextval('\"NfeRequestNumberSeq\"')"),
                    TipoLancamento = table.Column<string>(type: "text", nullable: false),
                    NfeNumero = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    Fornecedor = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Prioridade = table.Column<string>(type: "text", nullable: false),
                    PurchaseRequestId = table.Column<Guid>(type: "uuid", nullable: true),
                    PurchaseRequestNumber = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    Status = table.Column<string>(type: "text", nullable: false),
                    JustificativaRecusa = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    RequestedById = table.Column<Guid>(type: "uuid", nullable: false),
                    RequestedByName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ProcessedById = table.Column<Guid>(type: "uuid", nullable: true),
                    ProcessedByName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    ProcessedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NfeRequests", x => x.Id);
                    table.ForeignKey(
                        name: "FK_NfeRequests_PurchaseRequests_PurchaseRequestId",
                        column: x => x.PurchaseRequestId,
                        principalTable: "PurchaseRequests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_NfeRequests_Users_ProcessedById",
                        column: x => x.ProcessedById,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_NfeRequests_Users_RequestedById",
                        column: x => x.RequestedById,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "NfeRequestAuditLogs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    NfeRequestId = table.Column<Guid>(type: "uuid", nullable: false),
                    ActionByUserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ActionByName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Action = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    ChangesJson = table.Column<string>(type: "text", nullable: false),
                    OccurredAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NfeRequestAuditLogs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_NfeRequestAuditLogs_NfeRequests_NfeRequestId",
                        column: x => x.NfeRequestId,
                        principalTable: "NfeRequests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_NfeRequestAuditLogs_Users_ActionByUserId",
                        column: x => x.ActionByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_NfeRequestAuditLogs_ActionByUserId",
                table: "NfeRequestAuditLogs",
                column: "ActionByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_NfeRequestAuditLogs_NfeRequestId",
                table: "NfeRequestAuditLogs",
                column: "NfeRequestId");

            migrationBuilder.CreateIndex(
                name: "IX_NfeRequests_NfeRequestNumber",
                table: "NfeRequests",
                column: "NfeRequestNumber",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_NfeRequests_ProcessedById",
                table: "NfeRequests",
                column: "ProcessedById");

            migrationBuilder.CreateIndex(
                name: "IX_NfeRequests_PurchaseRequestId",
                table: "NfeRequests",
                column: "PurchaseRequestId");

            migrationBuilder.CreateIndex(
                name: "IX_NfeRequests_RequestedById",
                table: "NfeRequests",
                column: "RequestedById");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "NfeRequestAuditLogs");

            migrationBuilder.DropTable(
                name: "NfeRequests");

            migrationBuilder.DropSequence(
                name: "NfeRequestNumberSeq");
        }
    }
}
