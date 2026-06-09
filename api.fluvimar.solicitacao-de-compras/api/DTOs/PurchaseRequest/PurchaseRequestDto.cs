using System.ComponentModel.DataAnnotations;
using PurchaseRequestApi.Enums;

namespace PurchaseRequestApi.DTOs.PurchaseRequest;

public record PurchaseRequestDto(
    Guid Id,
    string RequestNumber,
    string AlmoxarifadoName,
    string AlmoxarifadoCode,
    string RequesterName,
    string? BuyerName,
    string Status,
    string[] NextAllowedStatuses,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    IEnumerable<PurchaseItemDto> Items
);

public record PurchaseItemDto(
    Guid Id,
    string? OldSystemCode,
    string? NewSystemCode,
    string ProductName,
    string? Description,
    decimal Quantity,
    string UnitOfMeasure,
    string? Supplier,
    string? OrderNumber
);

public record PurchaseItemInputDto(
    Guid? Id,
    string? OldSystemCode,
    string? NewSystemCode,
    [Required, MaxLength(255)] string ProductName,
    string? Description,
    [Range(0.001, double.MaxValue, ErrorMessage = "Quantidade deve ser maior que zero.")] decimal Quantity,
    [Required] UnitOfMeasure UnitOfMeasure,
    string? Supplier,
    string? OrderNumber
);

public record CreatePurchaseRequestDto(
    [Required] Guid AlmoxarifadoId,
    [Required, MinLength(1)] IEnumerable<PurchaseItemInputDto> Items
);

public record UpdateByRequesterDto(
    [Required, MinLength(1)] IEnumerable<PurchaseItemInputDto> Items,
    [Required, MinLength(5)] string Justification
);

public record UpdateByBuyerDto(
    Guid? BuyerId,
    IEnumerable<PurchaseItemInputDto>? Items,
    string? Status,
    [Required, MinLength(5)] string Justification
);
