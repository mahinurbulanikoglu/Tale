using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using Tale.Application.Interfaces;
using Tale.Application.Settings;

namespace Tale.Infrastructure.Security
{
	public class JwtTokenGenerator : IJwtTokenGenerator
	{
		private readonly JwtSettings _settings;

		public JwtTokenGenerator(IOptions<JwtSettings> options)
		{
			_settings = options.Value;
		}

		public (string Token, DateTime ExpiresAt) Generate(string userId, string userName, string email)
		{
			var claims = new[]
			{
				new Claim (ClaimTypes.NameIdentifier, userId),
				new Claim (ClaimTypes.Name, userName),
				new Claim (ClaimTypes.Email, email),
				new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())

			};

			var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_settings.Secret));
			var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
			var expires = DateTime.UtcNow.AddMinutes(_settings.ExpiryMinutes);

			var token = new JwtSecurityToken(
				issuer: _settings.Issuer,
				audience: _settings.Audience,
				claims: claims,
				expires: expires,
				signingCredentials: creds
				);

			return (new JwtSecurityTokenHandler().WriteToken(token), expires);

 		}
	}
}
