using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Tale.Application.Common;
using Tale.Application.DTOs.Books;

namespace Tale.Application.Interfaces
{
	public interface IBookApiClient
	{
		Task<PagedResult<BookInfoDto>> SearchAsync(
			string query,
			int page,
			int pageSize,
			bool newestFirst = false,
			CancellationToken ct = default);
		Task<BookInfoDto?> GetByIdAsync(
			string externalId,
			CancellationToken ct= default);
	}
}
