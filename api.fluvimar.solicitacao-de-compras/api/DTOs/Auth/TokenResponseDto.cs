namespace PurchaseRequestApi.DTOs.Auth;

public record TokenResponseDto(
    string Token,
    string Name,
    string Username,
    string Role,
    DateTime ExpiresAt,
    string[] Permissions
);
