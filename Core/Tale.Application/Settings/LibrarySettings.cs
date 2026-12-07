using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Tale.Application.Settings
{
	public class LibrarySettings
	{
		public List<string> Categories { get; set; } = new();
		public string PopularQuery { get; set; } = "subject:fiction";
		public string NewReleasesQuery { get; set; } = "subject:fiction";
	}
}
