using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Options;
using Tale.Application.Common;
using Tale.Application.DTOs.Books;
using Tale.Application.Interfaces;

namespace Tale.Infrastructure.ExternalApis.GoogleBooks;

public class GoogleBooksClient : IBookApiClient
{
	private readonly HttpClient _http;
	private readonly GoogleBooksSettings _settings;

	public GoogleBooksClient(HttpClient http, IOptions<GoogleBooksSettings> options)
	{
		_http = http;
		_settings = options.Value;
	}

	public async Task<PagedResult<BookInfoDto>> SearchAsync(
		string query, int page, int pageSize, bool newestFirst = false, CancellationToken ct = default)
	{
		var startIndex = (page - 1) * pageSize;
		var order = newestFirst ? "newest" : "relevance";
		var url = $"volumes?q={Uri.EscapeDataString(query)}&startIndex={startIndex}" +
				  $"&maxResults={pageSize}&printType=books&orderBy={order}{KeyParam(false)}";

		var response = await _http.GetFromJsonAsync<GoogleVolumesResponse>(url, ct);

		return new PagedResult<BookInfoDto>
		{
			Items = response?.Items?.Select(Map).ToList() ?? new List<BookInfoDto>(),
			TotalItems = response?.TotalItems ?? 0,
			Page = page,
			PageSize = pageSize
		};
	}

	public async Task<BookInfoDto?> GetByIdAsync(string externalId, CancellationToken ct = default)
	{
		var url = $"volumes/{Uri.EscapeDataString(externalId)}{KeyParam(true)}";
		using var response = await _http.GetAsync(url, ct);

		if (response.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.BadRequest)
			return null;

		response.EnsureSuccessStatusCode();
		var volume = await response.Content.ReadFromJsonAsync<GoogleVolume>(ct);
		return volume is null ? null : Map(volume);
	}

	private string KeyParam(bool isFirstParam)
		=> string.IsNullOrWhiteSpace(_settings.ApiKey)
			? string.Empty
			: $"{(isFirstParam ? "?" : "&")}key={Uri.EscapeDataString(_settings.ApiKey)}";

	private static BookInfoDto Map(GoogleVolume v)
	{
		var info = v.VolumeInfo;
		var cover = info?.ImageLinks?.Thumbnail ?? info?.ImageLinks?.SmallThumbnail;

		return new BookInfoDto
		{
			ExternalId = v.Id,
			Title = Cut(info?.Title, 500) ?? "Untitled",
			Authors = info?.Authors is { Count: > 0 } a ? Cut(string.Join(", ", a), 500) : null,
			Description = CleanHtml(info?.Description),
			CoverUrl = Cut(cover?.Replace("http://", "https://"), 1000),
			Category = Cut(info?.Categories?.FirstOrDefault(), 100),
			PageCount = info?.PageCount is > 0 ? info.PageCount : null,
			PublishedDate = Cut(info?.PublishedDate, 20)
		};
	}

	private static string? Cut(string? s, int max)
		=> s is null ? null : (s.Length <= max ? s : s[..max]);

	private static string? CleanHtml(string? s)
	{
		if (string.IsNullOrWhiteSpace(s)) return null;
		var noTags = Regex.Replace(s, "<.*?>", " ");
		return WebUtility.HtmlDecode(noTags).Trim();
	}
}