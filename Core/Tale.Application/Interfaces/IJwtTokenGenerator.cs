using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Tale.Application.Interfaces
{
	public interface IJwtTokenGenerator
	{
		(string Token, DateTime ExpiresAt) Generate(string userId, string userName, string email);
	}
}
