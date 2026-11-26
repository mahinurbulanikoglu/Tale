using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Tale.Application.DTOs.Lists
{
	public class BookListDto
	{
		public int Id { get; set; }
		public string Name { get; set; } = string.Empty;
		public bool IsDefault { get; set; }
		public int BookCount { get; set; }
		public DateTime CreatedAt { get; set; }
	}
}
