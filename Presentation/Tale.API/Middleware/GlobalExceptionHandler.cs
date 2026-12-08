using Microsoft.AspNetCore.Diagnostics;

namespace Tale.API.Middleware
{
	public class GlobalExceptionHandler : IExceptionHandler
	{
		private readonly ILogger<GlobalExceptionHandler> _logger;

		public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) => _logger = logger;
		public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
		{
			_logger.LogError(exception, "Beklenmeyen hata: {Method} {Path}",
				context.Request.Method, context.Request.Path);

			context.Response.StatusCode = StatusCodes.Status500InternalServerError;
			await context.Response.WriteAsJsonAsync(
				new { errors = new[] { "Beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar dene." } }, ct);

			return true;
		}

	}
}
