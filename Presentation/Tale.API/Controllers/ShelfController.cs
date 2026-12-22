using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tale.Application.Common;
using Tale.Application.DTOs.Shelf;
using Tale.Application.Interfaces;

namespace Tale.API.Controllers;

[Authorize]
[ApiController]
[Route("api/shelf")]
public class ShelfController : ControllerBase
{
	private readonly IShelfService _shelf;

	public ShelfController(IShelfService shelf) => _shelf = shelf;

	private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

	[HttpGet]
	public async Task<IActionResult> Get([FromQuery] int? year)
		=> ToActionResult(await _shelf.GetAsync(UserId, year ?? DateTime.UtcNow.Year));

	[HttpPost]
	public async Task<IActionResult> Place([FromBody] PlaceBookRequest request)
		=> ToActionResult(await _shelf.PlaceAsync(UserId, request));

	[HttpPut("{id:int}")]
	public async Task<IActionResult> Move(int id, [FromBody] MoveBookRequest request)
		=> ToActionResult(await _shelf.MoveAsync(UserId, id, request.SlotIndex));

	[HttpDelete("{id:int}")]
	public async Task<IActionResult> Remove(int id)
	{
		var result = await _shelf.RemoveAsync(UserId, id);
		return result.Succeeded ? NoContent() : ToActionResult(result);
	}

	private IActionResult ToActionResult<T>(Result<T> result) => result.Status switch
	{
		ResultStatus.Success => Ok(result.Data),
		ResultStatus.Unavailable => StatusCode(503, new { errors = result.Errors }),
		ResultStatus.NotFound => NotFound(new { errors = result.Errors }),
		_ => BadRequest(new { errors = result.Errors })
	};
}
