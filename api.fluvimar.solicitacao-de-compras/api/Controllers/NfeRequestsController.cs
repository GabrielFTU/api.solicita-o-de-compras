using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PurchaseRequestApi.DTOs.NfeRequest;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Controllers;

[ApiController]
[Route("api/nfe-requests")]
[Authorize]
public class NfeRequestsController(INfeRequestService service) : ControllerBase
{
    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private bool CanSeeAllNfe =>
        User.IsInRole("Admin") ||
        User.HasClaim("permission", "criar_nfe") ||
        User.HasClaim("permission", "lancar_nfe");

    [HttpGet]
    [Authorize(Policy = "PermVerNfe")]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? status = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50)
    {
        var result = await service.GetAllAsync(CanSeeAllNfe, status, page, pageSize);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    [Authorize(Policy = "PermVerNfe")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var nfeRequest = await service.GetByIdAsync(id, CanSeeAllNfe);
        return Ok(nfeRequest);
    }

    [HttpPost]
    [Authorize(Policy = "PermCriarNfe")]
    public async Task<IActionResult> Create([FromBody] CreateNfeRequestDto dto)
    {
        var nfeRequest = await service.CreateAsync(dto, CurrentUserId);
        return CreatedAtAction(nameof(GetById), new { id = nfeRequest.Id }, nfeRequest);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = "PermCriarNfe")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateNfeRequestDto dto)
    {
        var nfeRequest = await service.UpdateAsync(id, dto, CurrentUserId);
        return Ok(nfeRequest);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "PermCriarNfe")]
    public async Task<IActionResult> Delete(Guid id)
    {
        await service.DeleteAsync(id, CurrentUserId);
        return NoContent();
    }

    [HttpPatch("{id:guid}/lancar")]
    [Authorize(Policy = "PermLancarNfe")]
    public async Task<IActionResult> Lancar(Guid id)
    {
        var nfeRequest = await service.LancarAsync(id, CurrentUserId);
        return Ok(nfeRequest);
    }

    [HttpPatch("{id:guid}/recusar")]
    [Authorize(Policy = "PermLancarNfe")]
    public async Task<IActionResult> Recusar(Guid id, [FromBody] RecusarNfeDto dto)
    {
        var nfeRequest = await service.RecusarAsync(id, dto, CurrentUserId);
        return Ok(nfeRequest);
    }

    [HttpGet("{id:guid}/audit")]
    [Authorize(Policy = "PermVerNfe")]
    public async Task<IActionResult> GetAudit(Guid id)
    {
        var logs = await service.GetAuditLogsAsync(id);
        return Ok(logs);
    }
}
