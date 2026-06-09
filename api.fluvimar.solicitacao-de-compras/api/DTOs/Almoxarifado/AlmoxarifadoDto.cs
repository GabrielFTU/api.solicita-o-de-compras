using System.ComponentModel.DataAnnotations;

namespace PurchaseRequestApi.DTOs.Almoxarifado;

public record AlmoxarifadoDto(
    Guid Id,
    string Name,
    string Code,
    bool IsActive,
    DateTime CreatedAt
);

public record CreateAlmoxarifadoDto(
    [Required, MaxLength(100)] string Name,
    [Required, MaxLength(20)] string Code
);

public record AssignUserDto(
    [Required] Guid UserId
);
