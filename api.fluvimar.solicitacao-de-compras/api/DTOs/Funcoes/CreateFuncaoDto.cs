using System.ComponentModel.DataAnnotations;

namespace PurchaseRequestApi.DTOs.Funcoes;

public record CreateFuncaoDto(
    [Required, StringLength(80, MinimumLength = 1)] string Name,
    string[]? Permissions
);
