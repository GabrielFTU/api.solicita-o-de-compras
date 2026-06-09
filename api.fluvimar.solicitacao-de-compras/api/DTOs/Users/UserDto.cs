namespace PurchaseRequestApi.DTOs.Users;

public record UserDto(
    Guid Id,
    string Name,
    string Username,
    Guid? FuncaoId,
    string? FuncaoName,
    bool IsActive,
    DateTime CreatedAt,
    Guid[] AlmoxarifadoIds
);
