using Microsoft.EntityFrameworkCore;
using NSubstitute;
using Tale.Application.Common;
using Tale.Application.DTOs.Books;
using Tale.Application.DTOs.Lists;
using Tale.Application.Interfaces;
using Tale.Persistence.Context;
using Tale.Persistence.Services;
using Tale.UnitTests.Fakes;

namespace Tale.UnitTests.Lists;

public class BookListServiceTests : IDisposable
{
	private readonly SqliteDb _sqlite = new();
	private readonly AppDbContext _db;
	private readonly IBookService _books = Substitute.For<IBookService>();
	private readonly BookListService _service;
	private readonly string _alice;
	private readonly string _bob;

	public BookListServiceTests()
	{
		_alice = _sqlite.AddUser("alice");
		_bob = _sqlite.AddUser("bob");
		_db = _sqlite.CreateContext();
		_service = new BookListService(_db, _books);

		_books.GetDetailAsync(Arg.Any<string>())
			.Returns(c => Result<BookInfoDto>.Ok(Book(c.Arg<string>())));
	}

	public void Dispose()
	{
		_db.Dispose();
		_sqlite.Dispose();
	}

	private static BookInfoDto Book(string id) => new()
	{
		ExternalId = id,
		Title = $"Title {id}",
		Authors = "Author",
		PublishedDate = "2020",
	};

	private async Task<int> CreateList(string userId, string name) =>
		(await _service.CreateAsync(userId, name)).Data!.Id;

	private async Task<int> DefaultListId(string userId)
	{
		await _service.CreateDefaultListsAsync(userId);
		return (await _service.GetUserListsAsync(userId)).Data!.First().Id;
	}

	[Fact]
	public async Task CreateDefaultLists_CreatesTwoDefaultLists()
	{
		await _service.CreateDefaultListsAsync(_alice);

		var lists = (await _service.GetUserListsAsync(_alice)).Data!;

		Assert.Equal(["Wants To Read", "Read"], lists.Select(l => l.Name));
		Assert.All(lists, l => Assert.True(l.IsDefault));
	}

	[Fact]
	public async Task GetUserLists_ReturnsOnlyOwnLists_DefaultsFirst()
	{
		await _service.CreateDefaultListsAsync(_alice);
		await _service.CreateAsync(_alice, "Favorites");
		await _service.CreateAsync(_bob, "Bob's list");

		var lists = (await _service.GetUserListsAsync(_alice)).Data!;

		Assert.Equal(["Wants To Read", "Read", "Favorites"], lists.Select(l => l.Name));
	}

	[Fact]
	public async Task Create_TrimsName()
	{
		var result = await _service.CreateAsync(_alice, "  Summer  ");

		Assert.Equal("Summer", result.Data!.Name);
		Assert.False(result.Data.IsDefault);
	}

	[Theory]
	[InlineData("")]
	[InlineData("   ")]
	public async Task Create_EmptyName_Fails(string name)
	{
		var result = await _service.CreateAsync(_alice, name);

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Create_DuplicateNameIgnoringCase_Fails()
	{
		await _service.CreateAsync(_alice, "Favorites");

		var result = await _service.CreateAsync(_alice, "FAVORITES");

		Assert.Equal(ResultStatus.Failed, result.Status);
		Assert.Contains("Bu isimde bir listen zaten var.", result.Errors);
	}

	[Fact]
	public async Task Create_SameNameForDifferentUsers_Succeeds()
	{
		await _service.CreateAsync(_alice, "Favorites");

		var result = await _service.CreateAsync(_bob, "Favorites");

		Assert.True(result.Succeeded);
	}

	[Fact]
	public async Task Rename_ChangesName()
	{
		var id = await CreateList(_alice, "Old");

		var result = await _service.RenameAsync(_alice, id, "New");

		Assert.Equal("New", result.Data!.Name);
	}

	[Fact]
	public async Task Rename_OnlyCaseChange_Succeeds()
	{
		var id = await CreateList(_alice, "summer");

		var result = await _service.RenameAsync(_alice, id, "Summer");

		Assert.True(result.Succeeded);
	}

	[Fact]
	public async Task Rename_ToAnotherListsName_Fails()
	{
		await CreateList(_alice, "A");
		var id = await CreateList(_alice, "B");

		var result = await _service.RenameAsync(_alice, id, "a");

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Rename_DefaultList_Fails()
	{
		var id = await DefaultListId(_alice);

		var result = await _service.RenameAsync(_alice, id, "Other");

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Rename_OtherUsersList_ReturnsNotFound()
	{
		var id = await CreateList(_bob, "Bob's");

		var result = await _service.RenameAsync(_alice, id, "Mine");

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task Delete_RemovesListAndItsItems()
	{
		var id = await CreateList(_alice, "Temp");
		await _service.AddBookAsync(_alice, id, new AddBookRequest { ExternalId = "b1" });

		var result = await _service.DeleteAsync(_alice, id);

		Assert.True(result.Succeeded);
		Assert.False(await _db.BookLists.AnyAsync(l => l.Id == id));
		Assert.False(await _db.BookListItems.AnyAsync());
		Assert.True(await _db.Books.AnyAsync(b => b.ExternalId == "b1"));
	}

	[Fact]
	public async Task Delete_DefaultList_Fails()
	{
		var id = await DefaultListId(_alice);

		var result = await _service.DeleteAsync(_alice, id);

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Delete_OtherUsersList_ReturnsNotFound()
	{
		var id = await CreateList(_bob, "Bob's");

		var result = await _service.DeleteAsync(_alice, id);

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task GetListDetail_OtherUsersList_ReturnsNotFound()
	{
		var id = await CreateList(_bob, "Bob's");

		var result = await _service.GetListDetailAsync(_alice, id);

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task AddBook_SavesBookAndShowsInDetail()
	{
		var id = await CreateList(_alice, "Fantasy");

		var added = await _service.AddBookAsync(_alice, id, new AddBookRequest { ExternalId = "b1" });
		var detail = await _service.GetListDetailAsync(_alice, id);

		Assert.True(added.Succeeded);
		var book = Assert.Single(detail.Data!.Books);
		Assert.Equal("b1", book.ExternalId);
		Assert.Equal(added.Data!.Id, book.Id);
		Assert.Equal(1, (await _service.GetUserListsAsync(_alice)).Data!.Single().BookCount);
	}

	[Fact]
	public async Task AddBook_SameBookToTwoLists_StoresBookOnce()
	{
		var first = await CreateList(_alice, "One");
		var second = await CreateList(_alice, "Two");

		await _service.AddBookAsync(_alice, first, new AddBookRequest { ExternalId = "b1" });
		var result = await _service.AddBookAsync(_alice, second, new AddBookRequest { ExternalId = "b1" });

		Assert.True(result.Succeeded);
		Assert.Equal(1, await _db.Books.CountAsync());
		await _books.Received(1).GetDetailAsync("b1");
	}

	[Fact]
	public async Task AddBook_AlreadyInList_Fails()
	{
		var id = await CreateList(_alice, "Fantasy");
		await _service.AddBookAsync(_alice, id, new AddBookRequest { ExternalId = "b1" });

		var result = await _service.AddBookAsync(_alice, id, new AddBookRequest { ExternalId = "b1" });

		Assert.Equal(ResultStatus.Failed, result.Status);
		Assert.Contains("Bu kitap zaten listede.", result.Errors);
	}

	[Fact]
	public async Task AddBook_OtherUsersList_ReturnsNotFound()
	{
		var id = await CreateList(_bob, "Bob's");

		var result = await _service.AddBookAsync(_alice, id, new AddBookRequest { ExternalId = "b1" });

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task AddBook_BookNotFound_ReturnsNotFound()
	{
		var id = await CreateList(_alice, "Fantasy");
		_books.GetDetailAsync("missing")
			.Returns(Result<BookInfoDto>.NotFound("Kitap bulunamadı."));

		var result = await _service.AddBookAsync(_alice, id, new AddBookRequest { ExternalId = "missing" });

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task AddBook_BookServiceUnavailable_ReturnsUnavailable()
	{
		var id = await CreateList(_alice, "Fantasy");
		_books.GetDetailAsync("b1")
			.Returns(Result<BookInfoDto>.Unavailable("down"));

		var result = await _service.AddBookAsync(_alice, id, new AddBookRequest { ExternalId = "b1" });

		Assert.Equal(ResultStatus.Unavailable, result.Status);
		Assert.False(await _db.Books.AnyAsync());
	}

	[Fact]
	public async Task AddBook_BookWithoutAuthorsOrDate_Succeeds()
	{
		var id = await CreateList(_alice, "Fantasy");
		_books.GetDetailAsync("b1")
			.Returns(Result<BookInfoDto>.Ok(new BookInfoDto { ExternalId = "b1", Title = "Anonymous" }));

		var result = await _service.AddBookAsync(_alice, id, new AddBookRequest { ExternalId = "b1" });

		Assert.True(result.Succeeded);
	}

	[Fact]
	public void Model_MatchesGoogleBooksMapping()
	{
		var book = _db.Model.FindEntityType(typeof(Tale.Domain.Entities.Book))!;
		var authors = book.FindProperty("Authors")!;

		Assert.True(authors.IsNullable);
		Assert.Equal(500, authors.GetMaxLength());
		Assert.True(book.FindProperty("PublishedDate")!.IsNullable);
		Assert.Null(_db.Model.FindEntityType(typeof(Tale.Domain.Entities.BookListItem))!.FindProperty("BookId1"));
	}

	[Fact]
	public void Model_ListNamesAreUniquePerUser()
	{
		var list = _db.Model.FindEntityType(typeof(Tale.Domain.Entities.BookList))!;

		var index = Assert.Single(list.GetIndexes(), i => i.IsUnique);
		Assert.Equal(["UserId", "Name"], index.Properties.Select(p => p.Name));
	}

	[Fact]
	public async Task RemoveBook_RemovesOnlyFromThatList()
	{
		var first = await CreateList(_alice, "One");
		var second = await CreateList(_alice, "Two");
		var book = (await _service.AddBookAsync(_alice, first, new AddBookRequest { ExternalId = "b1" })).Data!;
		await _service.AddBookAsync(_alice, second, new AddBookRequest { ExternalId = "b1" });

		var result = await _service.RemoveBookAsync(_alice, first, book.Id);

		Assert.True(result.Succeeded);
		Assert.Empty((await _service.GetListDetailAsync(_alice, first)).Data!.Books);
		Assert.Single((await _service.GetListDetailAsync(_alice, second)).Data!.Books);
	}

	[Fact]
	public async Task RemoveBook_NotInList_ReturnsNotFound()
	{
		var id = await CreateList(_alice, "Fantasy");

		var result = await _service.RemoveBookAsync(_alice, id, 999);

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task RemoveBook_OtherUsersList_ReturnsNotFound()
	{
		var id = await CreateList(_bob, "Bob's");
		var book = (await _service.AddBookAsync(_bob, id, new AddBookRequest { ExternalId = "b1" })).Data!;

		var result = await _service.RemoveBookAsync(_alice, id, book.Id);

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}
}
