using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;
using Tale.Application.Common;
using Tale.Application.DTOs.Auth;
using Tale.Application.Interfaces;
using Tale.Persistence.Context;
using Tale.Persistence.Identity;
using Tale.Persistence.Services;
using Tale.UnitTests.Fakes;

namespace Tale.UnitTests.Auth;

public class AuthServiceTests : IDisposable
{
	private readonly SqliteDb _sqlite = new();
	private readonly ServiceProvider _provider;
	private readonly IJwtTokenGenerator _jwt = Substitute.For<IJwtTokenGenerator>();
	private readonly IBookListService _lists = Substitute.For<IBookListService>();
	private readonly AuthService _service;
	private static readonly DateTime Expires = new(2030, 1, 1, 0, 0, 0, DateTimeKind.Utc);

	public AuthServiceTests()
	{
		var services = new ServiceCollection();
		services.AddLogging();
		services.AddScoped(_ => _sqlite.CreateContext());
		services.AddIdentityCore<AppUser>(o =>
		{
			o.User.RequireUniqueEmail = true;
			o.Password.RequiredLength = 8;
			o.Password.RequireDigit = true;
			o.Password.RequireUppercase = false;
			o.Password.RequireNonAlphanumeric = false;
		}).AddEntityFrameworkStores<AppDbContext>();
		_provider = services.BuildServiceProvider();

		_jwt.Generate(default!, default!, default!).ReturnsForAnyArgs(("token", Expires));
		_service = new AuthService(_provider.GetRequiredService<UserManager<AppUser>>(), _jwt, _lists);
	}

	public void Dispose()
	{
		_provider.Dispose();
		_sqlite.Dispose();
	}

	private static RegisterRequest Register(string userName = "alice", string email = "alice@test.local") =>
		new() { UserName = userName, Email = email, Password = "password1" };

	[Fact]
	public async Task Register_CreatesUserDefaultListsAndToken()
	{
		var result = await _service.RegisterAsync(Register());

		Assert.True(result.Succeeded);
		Assert.Equal("token", result.Data!.Token);
		Assert.Equal(Expires, result.Data.ExpiresAt);
		Assert.Equal("alice", result.Data.UserName);
		Assert.Equal("alice@test.local", result.Data.Email);

		using var db = _sqlite.CreateContext();
		var user = await db.Users.SingleAsync();
		await _lists.Received(1).CreateDefaultListsAsync(user.Id);
		_jwt.Received(1).Generate(user.Id, "alice", "alice@test.local");
	}

	[Theory]
	[InlineData("short1")]
	[InlineData("nodigitshere")]
	public async Task Register_WeakPassword_FailsWithoutCreatingLists(string password)
	{
		var request = Register();
		request.Password = password;

		var result = await _service.RegisterAsync(request);

		Assert.Equal(ResultStatus.Failed, result.Status);
		Assert.NotEmpty(result.Errors);
		await _lists.DidNotReceiveWithAnyArgs().CreateDefaultListsAsync(default!);
	}

	[Fact]
	public async Task Register_DuplicateEmail_Fails()
	{
		await _service.RegisterAsync(Register());

		var result = await _service.RegisterAsync(Register(userName: "alice2"));

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Register_DuplicateUserName_Fails()
	{
		await _service.RegisterAsync(Register());

		var result = await _service.RegisterAsync(Register(email: "other@test.local"));

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Login_CorrectCredentials_ReturnsToken()
	{
		await _service.RegisterAsync(Register());

		var result = await _service.LoginAsync(new LoginRequest { Email = "alice@test.local", Password = "password1" });

		Assert.True(result.Succeeded);
		Assert.Equal("token", result.Data!.Token);
	}

	[Fact]
	public async Task Login_WrongPassword_FailsWithGenericMessage()
	{
		await _service.RegisterAsync(Register());

		var result = await _service.LoginAsync(new LoginRequest { Email = "alice@test.local", Password = "wrong-pass1" });

		Assert.Equal(ResultStatus.Failed, result.Status);
		Assert.Equal(["E posta veya şifre hatalı."], result.Errors);
	}

	[Fact]
	public async Task Login_UnknownEmail_FailsWithSameMessage()
	{
		var result = await _service.LoginAsync(new LoginRequest { Email = "nobody@test.local", Password = "password1" });

		Assert.Equal(["E posta veya şifre hatalı."], result.Errors);
	}
}
