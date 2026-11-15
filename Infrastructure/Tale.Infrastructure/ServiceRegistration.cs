using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Tale.Application.Interfaces;
using Tale.Application.Settings;
using Tale.Infrastructure.Security;


namespace Tale.Infrastructure;

public static class ServiceRegistration
{
	public static void AddInfrastructureService(this IServiceCollection services, IConfiguration configuration)
	{
		services.Configure<JwtSettings>(configuration.GetSection("Jwt"));
		services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();

	}
}
