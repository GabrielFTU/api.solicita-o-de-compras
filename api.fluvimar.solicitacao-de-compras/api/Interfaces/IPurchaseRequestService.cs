using PurchaseRequestApi.DTOs.PurchaseRequest;

namespace PurchaseRequestApi.Interfaces;

public interface IPurchaseRequestService
{
    Task<IEnumerable<PurchaseRequestDto>> GetAllAsync(Guid userId, string userRole);
    Task<PurchaseRequestDto> GetByIdAsync(Guid id, Guid userId, string userRole);
    Task<PurchaseRequestDto> CreateAsync(CreatePurchaseRequestDto dto, Guid requesterId, string requesterRole);
    Task<PurchaseRequestDto> UpdateByRequesterAsync(Guid id, UpdateByRequesterDto dto, Guid userId);
    Task<PurchaseRequestDto> UpdateByBuyerAsync(Guid id, UpdateByBuyerDto dto, Guid buyerId);
    Task<IEnumerable<AuditLogDto>> GetAuditLogsAsync(Guid id, Guid userId, string userRole);
    Task DeleteAsync(Guid id, Guid userId);
}
