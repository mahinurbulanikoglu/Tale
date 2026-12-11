using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Tale.Application.Settings;
using Tale.Infrastructure.Security;

namespace Tale.UnitTests.Auth;

public class JwtTokenGeneratorTests
{
	private readonly JwtSettings _settings = new()
	{
		Issuer = "tale-tests",
		Audience = "tale-tests-client",
		Secret = new string('k', 64),
		ExpiryMinutes = 30,
	};

	private TokenValidationParameters Validation(string? secret = null) => new()
	{
		ValidIssuer = _settings.Issuer,
		ValidAudience = _settings.Audience,
		IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret ?? _settings.Secret)),
		ClockSkew = TimeSpan.Zero,
	};

	private (string Token, DateTime ExpiresAt) Generate() =>
		new JwtTokenGenerator(Options.Create(_settings)).Generate("user-1", "alice", "alice@test.local");

	[Fact]
	public void Generate_TokenIsValid_AndCarriesUserClaims()
	{
		var (token, _) = Generate();

		var principal = new JwtSecurityTokenHandler { MapInboundClaims = true }
			.ValidateToken(token, Validation(), out _);

		Assert.Equal("user-1", principal.FindFirstValue(ClaimTypes.NameIdentifier));
		Assert.Equal("alice", principal.FindFirstValue(ClaimTypes.Name));
		Assert.Equal("alice@test.local", principal.FindFirstValue(ClaimTypes.Email));
	}

	[Fact]
	public void Generate_ExpiresAfterConfiguredMinutes()
	{
		var before = DateTime.UtcNow;

		var (token, expiresAt) = Generate();

		Assert.Equal(DateTimeKind.Utc, expiresAt.Kind);
		Assert.InRange(expiresAt, before.AddMinutes(30).AddSeconds(-1), DateTime.UtcNow.AddMinutes(30).AddSeconds(1));
		Assert.Equal(expiresAt, new JwtSecurityTokenHandler().ReadJwtToken(token).ValidTo, TimeSpan.FromSeconds(1));
	}

	[Fact]
	public void Generate_EachTokenHasUniqueId()
	{
		var handler = new JwtSecurityTokenHandler();

		var first = handler.ReadJwtToken(Generate().Token).Id;
		var second = handler.ReadJwtToken(Generate().Token).Id;

		Assert.NotEqual(first, second);
	}

	[Fact]
	public void Generate_TokenSignedWithOtherSecret_IsRejected()
	{
		var (token, _) = Generate();

		Assert.ThrowsAny<SecurityTokenException>(() =>
			new JwtSecurityTokenHandler().ValidateToken(token, Validation(new string('x', 64)), out _));
	}
}
