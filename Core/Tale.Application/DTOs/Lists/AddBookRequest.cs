using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Tale.Application.DTOs.Lists
{
	public class AddBookRequest
	{
		[Required,MaxLength(100)]
		public string ExternalId { get; set; } = string.Empty;

	//	[Required, MaxLength(500)]
	//	public string Title { get; set; } = string.Empty; 

	//	[MaxLength(100)] public string? Authors { get; set; }

	//	public string? Description { get; set; }
	//	[MaxLength(100)] public string? CoverUrl { get; set; }
	//	[MaxLength(100)] public string? Category { get; set; }
	//	public int? PageCount { get; set; }
	//	[MaxLength(20)] public string? PublishedDate { get; set; }
	}
}
