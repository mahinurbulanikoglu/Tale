using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Tale.Infrastructure.ExternalApis.GoogleBooks
{
	public class GoogleBooksSettings
	{
		public string BaseUrl { get; set; } = "https://www.googleapis.com/books/v1/";
		public string? ApiKey { get; set; }
	}
}
