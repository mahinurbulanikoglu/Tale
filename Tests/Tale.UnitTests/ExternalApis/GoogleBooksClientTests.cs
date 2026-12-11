using System.Net;
using Microsoft.Extensions.Options;
using Tale.Infrastructure.ExternalApis.GoogleBooks;
using Tale.UnitTests.Fakes;

namespace Tale.UnitTests.ExternalApis;

public class GoogleBooksClientTests
{
	private const string Volume = """
		{
		  "id": "abc123",
		  "volumeInfo": {
		    "title": "The Hobbit",
		    "authors": ["J.R.R. Tolkien", "Christopher Tolkien"],
		    "description": "<p>A <b>hobbit</b> &amp; a dragon.</p>",
		    "publishedDate": "1937-09-21",
		    "pageCount": 310,
		    "categories": ["Fiction", "Fantasy"],
		    "imageLinks": { "thumbnail": "http://books.google.com/cover.jpg" }
		  }
		}
		""";

	private static (GoogleBooksClient Client, FakeHttpMessageHandler Handler) Create(
		HttpStatusCode status, string body = "{}", string? apiKey = null)
	{
		var handler = new FakeHttpMessageHandler(status, body);
		var http = new HttpClient(handler) { BaseAddress = new Uri("https://example.test/books/v1/") };
		var client = new GoogleBooksClient(http, Options.Create(new GoogleBooksSettings { ApiKey = apiKey }));
		return (client, handler);
	}

	[Fact]
	public async Task GetById_MapsVolumeFields()
	{
		var (client, _) = Create(HttpStatusCode.OK, Volume);

		var book = await client.GetByIdAsync("abc123");

		Assert.NotNull(book);
		Assert.Equal("abc123", book.ExternalId);
		Assert.Equal("The Hobbit", book.Title);
		Assert.Equal("J.R.R. Tolkien, Christopher Tolkien", book.Authors);
		Assert.Equal("A  hobbit  & a dragon.", book.Description);
		Assert.Equal("https://books.google.com/cover.jpg", book.CoverUrl);
		Assert.Equal("Fiction", book.Category);
		Assert.Equal(310, book.PageCount);
		Assert.Equal("1937-09-21", book.PublishedDate);
	}

	[Fact]
	public async Task GetById_MissingFields_UsesDefaults()
	{
		var (client, _) = Create(HttpStatusCode.OK, """{ "id": "x", "volumeInfo": { "pageCount": 0 } }""");

		var book = await client.GetByIdAsync("x");

		Assert.NotNull(book);
		Assert.Equal("Untitled", book.Title);
		Assert.Null(book.Authors);
		Assert.Null(book.Description);
		Assert.Null(book.CoverUrl);
		Assert.Null(book.PageCount);
		Assert.Null(book.PublishedDate);
	}

	[Theory]
	[InlineData(HttpStatusCode.NotFound)]
	[InlineData(HttpStatusCode.BadRequest)]
	public async Task GetById_NotFoundOrBadRequest_ReturnsNull(HttpStatusCode status)
	{
		var (client, _) = Create(status);

		Assert.Null(await client.GetByIdAsync("missing"));
	}

	[Fact]
	public async Task GetById_ServerError_Throws()
	{
		var (client, _) = Create(HttpStatusCode.InternalServerError);

		await Assert.ThrowsAsync<HttpRequestException>(() => client.GetByIdAsync("abc"));
	}

	[Fact]
	public async Task GetById_WithApiKey_AddsKeyAsFirstParam()
	{
		var (client, handler) = Create(HttpStatusCode.OK, Volume, apiKey: "secret");

		await client.GetByIdAsync("abc123");

		Assert.Equal("https://example.test/books/v1/volumes/abc123?key=secret", handler.Requests.Single().ToString());
	}

	[Fact]
	public async Task Search_BuildsQueryString()
	{
		var (client, handler) = Create(HttpStatusCode.OK, """{ "totalItems": 0 }""", apiKey: "secret");

		await client.SearchAsync("lord of the rings", page: 3, pageSize: 20, newestFirst: true);

		var query = handler.Requests.Single().Query;
		Assert.Contains("q=lord%20of%20the%20rings", query);
		Assert.Contains("startIndex=40", query);
		Assert.Contains("maxResults=20", query);
		Assert.Contains("orderBy=newest", query);
		Assert.Contains("&key=secret", query);
	}

	[Fact]
	public async Task Search_MapsItemsAndPaging()
	{
		var (client, _) = Create(HttpStatusCode.OK, $$"""{ "totalItems": 57, "items": [{{Volume}}] }""");

		var result = await client.SearchAsync("hobbit", 2, 10);

		Assert.Equal(57, result.TotalItems);
		Assert.Equal(2, result.Page);
		Assert.Equal(10, result.PageSize);
		Assert.Equal("The Hobbit", Assert.Single(result.Items).Title);
	}

	[Fact]
	public async Task Search_NoItems_ReturnsEmptyList()
	{
		var (client, _) = Create(HttpStatusCode.OK, """{ "totalItems": 0 }""");

		var result = await client.SearchAsync("zzzz", 1, 20);

		Assert.Empty(result.Items);
	}

	[Fact]
	public async Task Search_ServerError_Throws()
	{
		var (client, _) = Create(HttpStatusCode.ServiceUnavailable);

		await Assert.ThrowsAsync<HttpRequestException>(() => client.SearchAsync("hobbit", 1, 20));
	}
}
