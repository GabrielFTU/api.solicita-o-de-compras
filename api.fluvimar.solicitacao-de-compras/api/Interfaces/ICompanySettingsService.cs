using PurchaseRequestApi.DTOs.Receipt;

namespace PurchaseRequestApi.Interfaces;

public interface ICompanySettingsService
{
    Task<CompanySettingsDto> GetAsync();
    Task<CompanySettingsDto> UpsertAsync(UpsertCompanySettingsDto dto);
}
