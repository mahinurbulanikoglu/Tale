using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Tale.Application.Common;
using Tale.Application.DTOs.Auth;

namespace Tale.Application.Interfaces
{
	public interface IAuthService
	{
		Task<Result<AuthResponse>> RegisterAsync(RegisterRequest request);
		Task<Result<AuthResponse>> LoginAsync(LoginRequest request);
	}
}
