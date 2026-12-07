using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Tale.Application.Interfaces;
using Tale.Application.Settings;
using Tale.Infrastructure.ExternalApis.GoogleBooks;
using Tale.Infrastructure.Security;
using Tale.Infrastructure.Services;

namespace Tale.Infrastructure;

public static class ServiceRegistration
{
	public static void AddInfrastructureService(this IServiceCollection services, IConfiguration configuration)
	{
		// JWT
		services.Configure<JwtSettings>(configuration.GetSection("Jwt"));
		services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();

		// Library (Google Books)
		services.Configure<GoogleBooksSettings>(configuration.GetSection("GoogleBooks"));
		services.Configure<LibrarySettings>(configuration.GetSection("Library"));
		services.AddMemoryCache();

		services.AddHttpClient<IBookApiClient, GoogleBooksClient>((sp, client) =>
		{
			var settings = sp.GetRequiredService<IOptions<GoogleBooksSettings>>().Value;
			client.BaseAddress = new Uri(settings.BaseUrl);
			client.Timeout = TimeSpan.FromSeconds(10);
		});

		services.AddScoped<IBookService, BookService>();
	}
}