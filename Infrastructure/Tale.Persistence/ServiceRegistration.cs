using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Tale.Application.Interfaces;
using Tale.Persistence.Context;
using Tale.Persistence.Identity;
using Tale.Persistence.Services;
using Microsoft.Extensions.Options;
using Tale.Application.Settings;

namespace Tale.Persistence
{
	public static class ServiceRegistration
	{
		public static void AddPersistenceService (this IServiceCollection services, IConfiguration configuration)
		{
			services.AddDbContext<AppDbContext>(options =>
				options.UseNpgsql(
					configuration.GetConnectionString("DefaultConnection")));


			services.AddIdentityCore<AppUser>(options =>
			{
				options.User.RequireUniqueEmail = true;
				options.Password.RequiredLength = 8;
				options.Password.RequireDigit = true;
				options.Password.RequireUppercase = false;
				options.Password.RequireNonAlphanumeric = false;
			}).AddEntityFrameworkStores<AppDbContext>();
			services.AddScoped<IAuthService, AuthService>();
			services.AddScoped<IBookListService, BookListService>();
			services.AddScoped<IShelfService, ShelfService>();

		}
	}
}
