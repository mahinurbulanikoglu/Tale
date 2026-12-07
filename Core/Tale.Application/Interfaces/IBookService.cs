using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Tale.Application.Common;
using Tale.Application.DTOs.Books;

namespace Tale.Application.Interfaces
{
	public interface IBookService
	{
		IReadOnlyList<string> GetCategories();
		Task<Result<PagedResult<BookInfoDto>>> SearchAsync(string query, int page, int pageSize);
		Task<Result<PagedResult<BookInfoDto>>> GetByCategoryAsync(string category, int page, int pageSize);
		Task<Result<PagedResult<BookInfoDto>>> GetPopularAsync(int page, int pageSize);
		Task<Result<PagedResult<BookInfoDto>>> GetNewReleasesAsync(int page, int pageSize);
		Task<Result<BookInfoDto>> GetDetailAsync(string externalId);
	}
}
