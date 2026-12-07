using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Tale.Application.Common;
using Tale.Application.DTOs.Books;
using Tale.Application.Interfaces;
using Tale.Application.Settings;

namespace Tale.Infrastructure.Services;

public class BookService : IBookService
{
	private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(10);
	private const string UnavailableMessage = "Kitap servisine şu anda ulaşılamıyor. Lütfen daha sonra tekrar dene.";

	private readonly IBookApiClient _client;
	private readonly IMemoryCache _cache;
	private readonly LibrarySettings _library;
	private readonly ILogger<BookService> _logger;

	public BookService(IBookApiClient client, IMemoryCache cache,
		IOptions<LibrarySettings> library, ILogger<BookService> logger)
	{
		_client = client;
		_cache = cache;
		_library = library.Value;
		_logger = logger;
	}

	public IReadOnlyList<string> GetCategories() => _library.Categories;

	public Task<Result<PagedResult<BookInfoDto>>> SearchAsync(string query, int page, int pageSize)
	{
		query = (query ?? string.Empty).Trim();
		if (query.Length < 2)
			return Task.FromResult(Result<PagedResult<BookInfoDto>>.Fail("Arama metni en az 2 karakter olmalı."));

		return QueryAsync(query, page, pageSize, newest: false);
	}

	public Task<Result<PagedResult<BookInfoDto>>> GetByCategoryAsync(string category, int page, int pageSize)
	{
		var match = _library.Categories
			.FirstOrDefault(c => c.Equals(category, StringComparison.OrdinalIgnoreCase));
		if (match is null)
			return Task.FromResult(Result<PagedResult<BookInfoDto>>.Fail("Geçersiz kategori."));

		return QueryAsync($"subject:\"{match}\"", page, pageSize, newest: false);
	}

	public Task<Result<PagedResult<BookInfoDto>>> GetPopularAsync(int page, int pageSize)
		=> QueryAsync(_library.PopularQuery, page, pageSize, newest: false);

	public Task<Result<PagedResult<BookInfoDto>>> GetNewReleasesAsync(int page, int pageSize)
		=> QueryAsync(_library.NewReleasesQuery, page, pageSize, newest: true);

	public async Task<Result<BookInfoDto>> GetDetailAsync(string externalId)
	{
		var key = $"detail:{externalId}";
		if (_cache.TryGetValue(key, out BookInfoDto? hit) && hit is not null)
			return Result<BookInfoDto>.Ok(hit);

		try
		{
			var book = await _client.GetByIdAsync(externalId);
			if (book is null) return Result<BookInfoDto>.NotFound("Kitap bulunamadı.");

			_cache.Set(key, book, CacheTtl);
			return Result<BookInfoDto>.Ok(book);
		}
		catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
		{
			_logger.LogWarning(ex, "Google Books detay isteği başarısız: {Id}", externalId);
			return Result<BookInfoDto>.Unavailable(UnavailableMessage);
		}
	}

	private async Task<Result<PagedResult<BookInfoDto>>> QueryAsync(string query, int page, int pageSize, bool newest)
	{
		page = Math.Max(page, 1);
		pageSize = Math.Clamp(pageSize, 1, 40);
		var key = $"q:{query.ToLowerInvariant()}|{page}|{pageSize}|{newest}";

		try
		{
			if (_cache.TryGetValue(key, out PagedResult<BookInfoDto>? hit) && hit is not null)
				return Result<PagedResult<BookInfoDto>>.Ok(hit);

			var result = await _client.SearchAsync(query, page, pageSize, newest);
			_cache.Set(key, result, CacheTtl);
			return Result<PagedResult<BookInfoDto>>.Ok(result);
		}
		catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
		{
			_logger.LogWarning(ex, "Google Books arama isteği başarısız: {Query}", query);
			return Result<PagedResult<BookInfoDto>>.Unavailable(UnavailableMessage);
		}
	}
}