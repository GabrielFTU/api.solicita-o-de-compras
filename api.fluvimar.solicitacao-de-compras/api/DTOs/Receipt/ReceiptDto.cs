using System.ComponentModel.DataAnnotations;
using PurchaseRequestApi.DTOs.PurchaseRequest;
using PurchaseRequestApi.Helpers;

namespace PurchaseRequestApi.DTOs.Receipt;

public record ReceiptDto(
    Guid     Id,
    int      ReceiptNumber,
    string   EmitterName,
    string   DocumentType,
    string   Document,
    decimal  Amount,
    string   AmountInWords,
    string   ReferringTo,
    DateTime IssuedAt,
    string   IssuedByName,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record CreateReceiptDto(
    [Required, MinLength(2), MaxLength(200), NoHtml] string EmitterName,
    [Required] string DocumentType,
    [Required, MinLength(11), MaxLength(18), NoHtml] string Document,
    [Range(0.01, 9_999_999.99)] decimal Amount,
    [Required, MinLength(1), MaxLength(500), NoHtml] string AmountInWords,
    [Required, MinLength(3), MaxLength(500), NoHtml] string ReferringTo,
    DateTime IssuedAt
);

public record UpdateReceiptDto(
    [Required, MinLength(2), MaxLength(200), NoHtml] string EmitterName,
    [Required] string DocumentType,
    [Required, MinLength(11), MaxLength(18), NoHtml] string Document,
    [Range(0.01, 9_999_999.99)] decimal Amount,
    [Required, MinLength(1), MaxLength(500), NoHtml] string AmountInWords,
    [Required, MinLength(3), MaxLength(500), NoHtml] string ReferringTo,
    DateTime IssuedAt
);

public record ReceiptAuditLogDto(
    Guid     Id,
    string   Action,
    string   ActionByName,
    IEnumerable<FieldChangeDto> Changes,
    DateTime OccurredAt
);

public record CompanySettingsDto(
    Guid   Id,
    string CompanyName,
    string Cnpj,
    string Cep,
    string Address,
    string Number,
    string Neighborhood,
    string City,
    string State,
    DateTime UpdatedAt
);

public record UpsertCompanySettingsDto(
    [Required, MaxLength(200), NoHtml] string CompanyName,
    [MaxLength(18), NoHtml]  string Cnpj,
    [MaxLength(9), NoHtml]   string Cep,
    [MaxLength(300), NoHtml] string Address,
    [MaxLength(20), NoHtml]  string Number,
    [MaxLength(100), NoHtml] string Neighborhood,
    [MaxLength(100), NoHtml] string City,
    [MaxLength(2), NoHtml]   string State
);
