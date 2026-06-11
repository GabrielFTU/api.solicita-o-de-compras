using PurchaseRequestApi.DTOs.PurchaseRequest;
using PurchaseRequestApi.DTOs.Receipt;

namespace PurchaseRequestApi.Interfaces;

public interface IReceiptService
{
    Task<PagedResult<ReceiptDto>> GetAllAsync(int page, int pageSize);
    Task<ReceiptDto> GetByIdAsync(Guid id);
    Task<ReceiptDto> CreateAsync(CreateReceiptDto dto, Guid userId);
    Task<ReceiptDto> UpdateAsync(Guid id, UpdateReceiptDto dto, Guid userId);
    Task DeleteAsync(Guid id, Guid userId);
    Task LogPrintAsync(Guid id, Guid userId);
    Task<IEnumerable<ReceiptAuditLogDto>> GetAuditLogsAsync(Guid id);
}
