using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PurchaseRequestApi.DTOs.Receipt;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Controllers;

[ApiController]
[Route("api/company-settings")]
[Authorize]
public class CompanySettingsController(ICompanySettingsService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var settings = await service.GetAsync();
        return Ok(settings);
    }

    [HttpPut]
    [Authorize(Policy = "PermGerenciarRecibos")]
    public async Task<IActionResult> Upsert([FromBody] UpsertCompanySettingsDto dto)
    {
        var settings = await service.UpsertAsync(dto);
        return Ok(settings);
    }
}
