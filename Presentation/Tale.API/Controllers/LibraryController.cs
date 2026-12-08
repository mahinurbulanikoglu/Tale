using Microsoft.AspNetCore.Mvc;
using Tale.Application.Common;
using Tale.Application.Interfaces;

namespace Tale.API.Controllers
{
	[ApiController]
	[Route("api/library")]
	public class LibraryController : ControllerBase
	{
		private readonly IBookService _books;

		public LibraryController(IBookService books) => _books = books;

		[HttpGet("categories")]
		public IActionResult GetCategories() => Ok(_books.GetCategories());


		[HttpGet("search")]
		public async Task<IActionResult> Search(
			[FromQuery] string q,
			[FromQuery] int page = 1,
			[FromQuery] int pageSize = 20) => ToActionResult(await _books.SearchAsync(q, page, pageSize));


		[HttpGet("categories/{name}/books")]
		public async Task<IActionResult> GetByCategory(string name, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
		=> ToActionResult(await _books.GetByCategoryAsync(name, page, pageSize));

		[HttpGet("popular")]
		public async Task<IActionResult> GetPopular([FromQuery] int page = 1, [FromQuery] int pageSize = 12)
		=> ToActionResult(await _books.GetPopularAsync(page, pageSize));

		[HttpGet("new-releases")]
		public async Task<IActionResult> GetNewReleases([FromQuery] int page = 1, [FromQuery] int pageSize = 12)
	    => ToActionResult(await _books.GetNewReleasesAsync(page, pageSize));




		[HttpGet("boom")]
		public IActionResult Boom() => throw new Exception("test hatası");




		[HttpGet("books/{externalId}")]
		public async Task<IActionResult> GetBook(string externalId)
			=> ToActionResult(await _books.GetDetailAsync(externalId));

		private IActionResult ToActionResult<T>(Result<T> result) => result.Status switch
		{
			ResultStatus.Success => Ok(result.Data),
			ResultStatus.NotFound => NotFound(new { errors = result.Errors }),
			ResultStatus.Unavailable => StatusCode(503, new { errors = result.Errors }),
			_ => BadRequest(new { errors = result.Errors })
		};

	}
}
