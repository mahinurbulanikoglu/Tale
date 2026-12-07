using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tale.Application.Common;
using Tale.Application.DTOs.Lists;
using Tale.Application.Interfaces;

namespace Tale.API.Controllers;

[Authorize]
[ApiController]
[Route("api/lists")]
public class ListsController : ControllerBase
{
	private readonly IBookListService _lists;

	public ListsController(IBookListService lists) => _lists = lists;

	private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

	[HttpGet]
	public async Task<IActionResult> GetMine()
		=> ToActionResult(await _lists.GetUserListsAsync(UserId));

	[HttpGet("{id:int}")]
	public async Task<IActionResult> GetById(int id)
		=> ToActionResult(await _lists.GetListDetailAsync(UserId, id));

	[HttpPost]
	public async Task<IActionResult> Create([FromBody] CreateListRequest request)
	{
		var result = await _lists.CreateAsync(UserId, request.Name);
		if (!result.Succeeded) return ToActionResult(result);
		return CreatedAtAction(nameof(GetById), new { id = result.Data!.Id }, result.Data);
	}

	[HttpPut("{id:int}")]
	public async Task<IActionResult> Rename(int id, [FromBody] CreateListRequest request)
		=> ToActionResult(await _lists.RenameAsync(UserId, id, request.Name));

	[HttpDelete("{id:int}")]
	public async Task<IActionResult> Delete(int id)
	{
		var result = await _lists.DeleteAsync(UserId, id);
		return result.Succeeded ? NoContent() : ToActionResult(result);
	}

	[HttpPost("{id:int}/books")]
	public async Task<IActionResult> AddBook(int id, [FromBody] AddBookRequest request)
		=> ToActionResult(await _lists.AddBookAsync(UserId, id, request));

	[HttpDelete("{id:int}/books/{bookId:int}")]
	public async Task<IActionResult> RemoveBook(int id, int bookId)
	{
		var result = await _lists.RemoveBookAsync(UserId, id, bookId);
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