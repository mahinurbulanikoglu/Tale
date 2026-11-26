using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Tale.Application.Interfaces;
using Microsoft.AspNetCore.Identity;
using Tale.Application.Common;
using Tale.Application.DTOs.Auth;
using Tale.Persistence.Identity;


namespace Tale.Persistence.Services
{
	public class AuthService : IAuthService
	{
		private readonly UserManager<AppUser> _userManager;
		private readonly IJwtTokenGenerator _jwt;
		private readonly IBookListService _lists;

		public AuthService(UserManager<AppUser> userManager, IJwtTokenGenerator jwt, IBookListService lists)
		{
			_userManager = userManager;
			_jwt = jwt;
			_lists = lists;
		}

		public async Task<Result<AuthResponse>> RegisterAsync(RegisterRequest request)
		{
			var user = new AppUser { UserName = request.UserName, Email = request.Email };

			var result = await _userManager.CreateAsync(user, request.Password);
			if (!result.Succeeded)
			{
				return Result<AuthResponse>.Fail(result.Errors.Select(e => e.Description));
				
			}
			await _lists.CreateDefaultListsAsync(user.Id);
			return Result<AuthResponse>.Ok(BuildResponse(user));
		}
		public async Task<Result<AuthResponse>> LoginAsync(LoginRequest request)
		{
			var user = await _userManager.FindByEmailAsync(request.Email);
			if (user == null || !await _userManager.CheckPasswordAsync(user, request.Password))
				return Result<AuthResponse>.Fail("E posta veya şifre hatalı.");
			return Result<AuthResponse>.Ok(BuildResponse(user));
		}

		private AuthResponse BuildResponse(AppUser user)
		{
			var (token, expires) = _jwt.Generate(user.Id, user.UserName!, user.Email!);
			return new AuthResponse
			{
				Token = token,
				ExpiresAt = expires,
				UserName =user.UserName,
				Email = user.Email
			};
		}
	}
}
