namespace PurchaseRequestApi.DTOs.Funcoes;

public record FuncaoDto(
    Guid Id,
    string Name,
    string[] Permissions,
    DateTime CreatedAt
);
