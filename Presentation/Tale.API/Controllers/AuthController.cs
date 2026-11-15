using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tale.Application.DTOs.Auth;
using Tale.Application.Interfaces;

namespace Tale.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
	private readonly IAuthService _auth;

	public AuthController(IAuthService auth) => _auth = auth;

	[HttpPost("register")]
	public async Task<IActionResult> Register([FromBody] RegisterRequest request)
	{
		var result = await _auth.RegisterAsync(request);
		if (!result.Succeeded) return BadRequest(new { errors = result.Errors });
		return Ok(result.Data);
	}

	[HttpPost("login")]
	public async Task<IActionResult> Login([FromBody] LoginRequest request)
	{
		var result = await _auth.LoginAsync(request);
		if (!result.Succeeded) return Unauthorized(new { errors = result.Errors });
		return Ok(result.Data);
	}

	[Authorize]
	[HttpGet("me")]
	public IActionResult Me() => Ok(new
	{
		Id = User.FindFirstValue(ClaimTypes.NameIdentifier),
		Name = User.Identity?.Name
	});
}