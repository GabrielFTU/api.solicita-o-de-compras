using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PurchaseRequestApi.DTOs.Receipt;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Controllers;

[ApiController]
[Route("api/receipts")]
[Authorize(Policy = "PermGerenciarRecibos")]
public class ReceiptsController(IReceiptService service) : ControllerBase
{
    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50)
    {
        var result = await service.GetAllAsync(page, pageSize);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var receipt = await service.GetByIdAsync(id);
        return Ok(receipt);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateReceiptDto dto)
    {
        var receipt = await service.CreateAsync(dto, CurrentUserId);
        return CreatedAtAction(nameof(GetById), new { id = receipt.Id }, receipt);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateReceiptDto dto)
    {
        var receipt = await service.UpdateAsync(id, dto, CurrentUserId);
        return Ok(receipt);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        await service.DeleteAsync(id, CurrentUserId);
        return NoContent();
    }

    [HttpPost("{id:guid}/print")]
    public async Task<IActionResult> LogPrint(Guid id)
    {
        await service.LogPrintAsync(id, CurrentUserId);
        return NoContent();
    }

    [HttpGet("{id:guid}/audit")]
    public async Task<IActionResult> GetAudit(Guid id)
    {
        var logs = await service.GetAuditLogsAsync(id);
        return Ok(logs);
    }
}
