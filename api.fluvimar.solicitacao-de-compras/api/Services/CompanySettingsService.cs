using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Data;
using PurchaseRequestApi.DTOs.Receipt;
using PurchaseRequestApi.Entities;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Services;

public class CompanySettingsService(AppDbContext db) : ICompanySettingsService
{
    public async Task<CompanySettingsDto> GetAsync()
    {
        var settings = await db.CompanySettings.FirstOrDefaultAsync()
            ?? CompanySettings.CreateDefault();
        return ToDto(settings);
    }

    public async Task<CompanySettingsDto> UpsertAsync(UpsertCompanySettingsDto dto)
    {
        var settings = await db.CompanySettings.FirstOrDefaultAsync();
        if (settings is null)
        {
            settings = CompanySettings.CreateDefault();
            db.CompanySettings.Add(settings);
        }

        settings.Update(dto.CompanyName, dto.Cnpj, dto.Cep, dto.Address,
            dto.Number, dto.Neighborhood, dto.City, dto.State);

        await db.SaveChangesAsync();
        return ToDto(settings);
    }

    private static CompanySettingsDto ToDto(CompanySettings s) => new(
        Id:           s.Id,
        CompanyName:  s.CompanyName,
        Cnpj:         s.Cnpj,
        Cep:          s.Cep,
        Address:      s.Address,
        Number:       s.Number,
        Neighborhood: s.Neighborhood,
        City:         s.City,
        State:        s.State,
        UpdatedAt:    s.UpdatedAt
    );
}
