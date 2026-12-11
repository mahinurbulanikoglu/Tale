using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using NSubstitute;
using NSubstitute.ExceptionExtensions;
using Tale.Application.Common;
using Tale.Application.DTOs.Books;
using Tale.Application.Interfaces;
using Tale.Application.Settings;
using Tale.Infrastructure.Services;

namespace Tale.UnitTests.Library;

public class BookServiceTests
{
	private readonly IBookApiClient _client = Substitute.For<IBookApiClient>();
	private readonly BookService _service;

	public BookServiceTests()
	{
		var settings = new LibrarySettings
		{
			Categories = ["Fiction", "Science Fiction"],
			PopularQuery = "popular-query",
			NewReleasesQuery = "new-query",
		};

		_service = new BookService(
			_client,
			new MemoryCache(new MemoryCacheOptions()),
			Options.Create(settings),
			NullLogger<BookService>.Instance);

		_client.SearchAsync(default!, default, default, default, default)
			.ReturnsForAnyArgs(new PagedResult<BookInfoDto> { Page = 1, PageSize = 20 });
	}

	[Fact]
	public void GetCategories_ReturnsConfiguredCategories()
	{
		Assert.Equal(["Fiction", "Science Fiction"], _service.GetCategories());
	}

	[Fact]
	public async Task GetByCategory_UnknownCategory_FailsWithoutCallingGoogle()
	{
		var result = await _service.GetByCategoryAsync("Cooking", 1, 20);

		Assert.Equal(ResultStatus.Failed, result.Status);
		Assert.Contains("Geçersiz kategori.", result.Errors);
		await _client.DidNotReceiveWithAnyArgs().SearchAsync(default!, default, default, default, default);
	}

	[Fact]
	public async Task GetByCategory_IsCaseInsensitive_AndSearchesBySubject()
	{
		var result = await _service.GetByCategoryAsync("science fiction", 1, 20);

		Assert.True(result.Succeeded);
		await _client.Received(1).SearchAsync("subject:\"Science Fiction\"", 1, 20, false, Arg.Any<CancellationToken>());
	}

	[Theory]
	[InlineData("")]
	[InlineData("a")]
	[InlineData("  a  ")]
	public async Task Search_QueryShorterThanTwoCharacters_Fails(string query)
	{
		var result = await _service.SearchAsync(query, 1, 20);

		Assert.Equal(ResultStatus.Failed, result.Status);
		await _client.DidNotReceiveWithAnyArgs().SearchAsync(default!, default, default, default, default);
	}

	[Fact]
	public async Task Search_ClampsPageAndPageSize()
	{
		await _service.SearchAsync("tolkien", 0, 500);

		await _client.Received(1).SearchAsync("tolkien", 1, 40, false, Arg.Any<CancellationToken>());
	}

	[Fact]
	public async Task Search_SameQueryTwice_CallsGoogleOnce()
	{
		await _service.SearchAsync("Tolkien", 1, 20);
		await _service.SearchAsync("tolkien", 1, 20);

		await _client.ReceivedWithAnyArgs(1).SearchAsync(default!, default, default, default, default);
	}

	[Fact]
	public async Task Search_DifferentPages_AreCachedSeparately()
	{
		await _service.SearchAsync("tolkien", 1, 20);
		await _service.SearchAsync("tolkien", 2, 20);

		await _client.ReceivedWithAnyArgs(2).SearchAsync(default!, default, default, default, default);
	}

	[Fact]
	public async Task Search_GoogleUnreachable_ReturnsUnavailable()
	{
		_client.SearchAsync(default!, default, default, default, default)
			.ThrowsAsyncForAnyArgs(new HttpRequestException("down"));

		var result = await _service.SearchAsync("tolkien", 1, 20);

		Assert.Equal(ResultStatus.Unavailable, result.Status);
	}

	[Fact]
	public async Task Search_GoogleTimesOut_ReturnsUnavailable()
	{
		_client.SearchAsync(default!, default, default, default, default)
			.ThrowsAsyncForAnyArgs(new TaskCanceledException());

		var result = await _service.SearchAsync("tolkien", 1, 20);

		Assert.Equal(ResultStatus.Unavailable, result.Status);
	}

	[Fact]
	public async Task Search_FailedRequest_IsNotCached()
	{
		_client.SearchAsync(default!, default, default, default, default)
			.ThrowsAsyncForAnyArgs(new HttpRequestException("down"));
		await _service.SearchAsync("tolkien", 1, 20);

		_client.SearchAsync(default!, default, default, default, default)
			.ReturnsForAnyArgs(new PagedResult<BookInfoDto>());
		var result = await _service.SearchAsync("tolkien", 1, 20);

		Assert.True(result.Succeeded);
	}

	[Fact]
	public async Task GetPopular_UsesPopularQuery()
	{
		await _service.GetPopularAsync(1, 12);

		await _client.Received(1).SearchAsync("popular-query", 1, 12, false, Arg.Any<CancellationToken>());
	}

	[Fact]
	public async Task GetNewReleases_UsesNewReleasesQuery_NewestFirst()
	{
		await _service.GetNewReleasesAsync(1, 12);

		await _client.Received(1).SearchAsync("new-query", 1, 12, true, Arg.Any<CancellationToken>());
	}

	[Fact]
	public async Task GetDetail_BookMissing_ReturnsNotFound()
	{
		_client.GetByIdAsync("missing", Arg.Any<CancellationToken>()).Returns((BookInfoDto?)null);

		var result = await _service.GetDetailAsync("missing");

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task GetDetail_SecondCall_ComesFromCache()
	{
		_client.GetByIdAsync("abc", Arg.Any<CancellationToken>())
			.Returns(new BookInfoDto { ExternalId = "abc", Title = "Book" });

		var first = await _service.GetDetailAsync("abc");
		var second = await _service.GetDetailAsync("abc");

		Assert.Equal("Book", first.Data?.Title);
		Assert.Equal("Book", second.Data?.Title);
		await _client.Received(1).GetByIdAsync("abc", Arg.Any<CancellationToken>());
	}

	[Fact]
	public async Task GetDetail_GoogleUnreachable_ReturnsUnavailable()
	{
		_client.GetByIdAsync("abc", Arg.Any<CancellationToken>()).ThrowsAsync(new HttpRequestException("down"));

		var result = await _service.GetDetailAsync("abc");

		Assert.Equal(ResultStatus.Unavailable, result.Status);
	}
}
