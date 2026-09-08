using PurchaseRequestApi.DTOs.PurchaseRequest;

namespace PurchaseRequestApi.Interfaces;

public interface IPurchaseRequestService
{
    Task<PagedResult<PurchaseRequestDto>> GetAllAsync(Guid userId, string userRole, string? status, int page, int pageSize);
    Task<PurchaseRequestDto> GetByIdAsync(Guid id, Guid userId, string userRole);
    Task<PurchaseRequestDto> CreateAsync(CreatePurchaseRequestDto dto, Guid requesterId, string requesterRole);
    Task<PurchaseRequestDto> UpdateByRequesterAsync(Guid id, UpdateByRequesterDto dto, Guid userId, bool canEditOthersRequests);
    Task<PurchaseRequestDto> UpdateByBuyerAsync(Guid id, UpdateByBuyerDto dto, Guid buyerId);
    Task<PurchaseRequestDto> ChangeStatusAsync(Guid id, ChangeStatusDto dto, Guid userId);
    Task<PurchaseRequestDto> RecusarAsync(Guid id, RecusarPurchaseRequestDto dto, Guid userId);
    Task<IEnumerable<AuditLogDto>> GetAuditLogsAsync(Guid id, Guid userId, string userRole);
    Task DeleteAsync(Guid id, Guid userId);
}
