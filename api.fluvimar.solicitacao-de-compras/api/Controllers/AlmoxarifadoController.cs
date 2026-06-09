using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PurchaseRequestApi.DTOs.Almoxarifado;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Controllers;

[ApiController]
[Route("api/almoxarifados")]
[Authorize]
public class AlmoxarifadoController(IAlmoxarifadoService service) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string UserRole => User.FindFirstValue(ClaimTypes.Role)!;

    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<AlmoxarifadoDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll() =>
        Ok(await service.GetAllAsync());

    [HttpGet("me")]
    [ProducesResponseType(typeof(IEnumerable<AlmoxarifadoDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMy() =>
        Ok(await service.GetByUserAsync(UserId, UserRole));

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(AlmoxarifadoDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(Guid id) =>
        Ok(await service.GetByIdAsync(id));

    [HttpPost]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(typeof(AlmoxarifadoDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Create([FromBody] CreateAlmoxarifadoDto dto)
    {
        var result = await service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPost("{id:guid}/usuarios")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AssignUser(Guid id, [FromBody] AssignUserDto dto)
    {
        await service.AssignUserAsync(id, dto.UserId);
        return NoContent();
    }

    [HttpDelete("{id:guid}/usuarios/{userId:guid}")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemoveUser(Guid id, Guid userId)
    {
        await service.RemoveUserAsync(id, userId);
        return NoContent();
    }
}
