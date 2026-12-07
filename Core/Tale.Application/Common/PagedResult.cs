using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;


namespace Tale.Application.Common
{
	public class PagedResult<T>
	{
		public List<T> Items { get; set; } = new();
		public int TotalItems {  get; set; }
		public int Page {  get; set; }
		public int PageSize { get; set; }
		public bool HasMore => Page * PageSize < TotalItems;
	}
}
