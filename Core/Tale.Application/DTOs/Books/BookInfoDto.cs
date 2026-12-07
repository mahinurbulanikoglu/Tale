using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Tale.Application.DTOs.Books
{
	public class BookInfoDto
	{
		public string ExternalId { get; set; } =string.Empty;
		public string Title { get; set; } = string.Empty;
		public string? Authors { get; set; }
		public string? Description { get; set; }

		public string? CoverUrl { get; set; }
		public string? Category { get; set; }
		public int? PageCount { get; set; }
		public string? PublishedDate { get; set; }


	}
}
