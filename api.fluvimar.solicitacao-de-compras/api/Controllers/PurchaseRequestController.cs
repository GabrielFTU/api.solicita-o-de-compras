using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PurchaseRequestApi.DTOs.PurchaseRequest;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Controllers;

[ApiController]
[Route("api/purchase-requests")]
[Authorize]
public class PurchaseRequestController(IPurchaseRequestService service) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string UserRole => User.FindFirstValue(ClaimTypes.Role)!;
    private bool HasPermission(string perm) => User.IsInRole("Admin") || User.HasClaim("permission", perm);

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<PurchaseRequestDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? status = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50) =>
        Ok(await service.GetAllAsync(UserId, UserRole, status, page, pageSize));

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(PurchaseRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(Guid id) =>
        Ok(await service.GetByIdAsync(id, UserId, UserRole));

    [HttpPost]
    [Authorize(Policy = "PermCriarSolicitacao")]
    [ProducesResponseType(typeof(PurchaseRequestDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Create([FromBody] CreatePurchaseRequestDto dto)
    {
        var result = await service.CreateAsync(dto, UserId, UserRole);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPatch("{id:guid}/solicitante")]
    [Authorize(Policy = "PermCriarSolicitacao")]
    [ProducesResponseType(typeof(PurchaseRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateByRequester(Guid id, [FromBody] UpdateByRequesterDto dto) =>
        Ok(await service.UpdateByRequesterAsync(id, dto, UserId, HasPermission("editar_solicitacao_terceiros")));

    [HttpPatch("{id:guid}/comprador")]
    [Authorize(Policy = "PermAlterarStatus")]
    [ProducesResponseType(typeof(PurchaseRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateByBuyer(Guid id, [FromBody] UpdateByBuyerDto dto) =>
        Ok(await service.UpdateByBuyerAsync(id, dto, UserId));

    [HttpPatch("{id:guid}/status")]
    [Authorize(Policy = "PermAlterarStatus")]
    [ProducesResponseType(typeof(PurchaseRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ChangeStatus(Guid id, [FromBody] ChangeStatusDto dto) =>
        Ok(await service.ChangeStatusAsync(id, dto, UserId));

    [HttpPatch("{id:guid}/recusar")]
    [Authorize(Policy = "PermAlterarStatus")]
    [ProducesResponseType(typeof(PurchaseRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Recusar(Guid id, [FromBody] RecusarPurchaseRequestDto dto) =>
        Ok(await service.RecusarAsync(id, dto, UserId));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "PermExcluirSolicitacao")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id)
    {
        await service.DeleteAsync(id, UserId);
        return NoContent();
    }

    [HttpGet("{id:guid}/auditoria")]
    [ProducesResponseType(typeof(IEnumerable<AuditLogDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAuditLogs(Guid id) =>
        Ok(await service.GetAuditLogsAsync(id, UserId, UserRole));
}
