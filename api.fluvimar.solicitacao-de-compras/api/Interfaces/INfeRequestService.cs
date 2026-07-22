using PurchaseRequestApi.DTOs.NfeRequest;
using PurchaseRequestApi.DTOs.PurchaseRequest;

namespace PurchaseRequestApi.Interfaces;

public interface INfeRequestService
{
    Task<PagedResult<NfeRequestDto>> GetAllAsync(bool canSeeAll, string? status, int page, int pageSize);
    Task<NfeRequestDto> GetByIdAsync(Guid id, bool canSeeAll);
    Task<NfeRequestDto> CreateAsync(CreateNfeRequestDto dto, Guid userId);
    Task<NfeRequestDto> UpdateAsync(Guid id, UpdateNfeRequestDto dto, Guid userId);
    Task DeleteAsync(Guid id, Guid userId);
    Task<NfeRequestDto> LancarAsync(Guid id, Guid userId);
    Task<NfeRequestDto> RecusarAsync(Guid id, RecusarNfeDto dto, Guid userId);
    Task<IEnumerable<NfeRequestAuditLogDto>> GetAuditLogsAsync(Guid id);
}
