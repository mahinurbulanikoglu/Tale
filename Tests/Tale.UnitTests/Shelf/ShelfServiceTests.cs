using Microsoft.EntityFrameworkCore;
using NSubstitute;
using Tale.Application.Common;
using Tale.Application.DTOs.Books;
using Tale.Application.DTOs.Lists;
using Tale.Application.DTOs.Shelf;
using Tale.Application.Interfaces;
using Tale.Persistence.Context;
using Tale.Persistence.Services;
using Tale.UnitTests.Fakes;

namespace Tale.UnitTests.Shelf;

public class ShelfServiceTests : IDisposable
{
	private readonly SqliteDb _sqlite = new();
	private readonly AppDbContext _db;
	private readonly IBookService _books = Substitute.For<IBookService>();
	private readonly BookListService _lists;
	private readonly ShelfService _service;
	private readonly string _alice;
	private readonly string _bob;
	private readonly int _year = DateTime.UtcNow.Year;

	public ShelfServiceTests()
	{
		_alice = _sqlite.AddUser("alice");
		_bob = _sqlite.AddUser("bob");
		_db = _sqlite.CreateContext();
		_lists = new BookListService(_db, _books);
		_service = new ShelfService(_db);

		_books.GetDetailAsync(Arg.Any<string>())
			.Returns(c => Result<BookInfoDto>.Ok(new BookInfoDto
			{
				ExternalId = c.Arg<string>(),
				Title = $"Title {c.Arg<string>()}",
				Authors = "Author",
			}));
	}

	public void Dispose()
	{
		_db.Dispose();
		_sqlite.Dispose();
	}

	private async Task<int> ListId(string userId, string name)
	{
		var lists = (await _lists.GetUserListsAsync(userId)).Data!;
		if (lists.Count == 0)
		{
			await _lists.CreateDefaultListsAsync(userId);
			lists = (await _lists.GetUserListsAsync(userId)).Data!;
		}
		return lists.FirstOrDefault(l => l.Name == name)?.Id ?? (await _lists.CreateAsync(userId, name)).Data!.Id;
	}

	private async Task<int> AddTo(string userId, string listName, string externalId)
	{
		var listId = await ListId(userId, listName);
		await _lists.AddBookAsync(userId, listId, new AddBookRequest { ExternalId = externalId });
		return await _db.BookListItems
			.Where(i => i.BookListId == listId && i.Book.ExternalId == externalId)
			.Select(i => i.Id).SingleAsync();
	}

	private Task<int> AddToRead(string userId, string externalId) => AddTo(userId, "Read", externalId);

	private async Task<int> Place(string userId, int itemId, int slot) =>
		(await _service.PlaceAsync(userId, new PlaceBookRequest { BookListItemId = itemId, SlotIndex = slot })).Data!.Id;

	[Fact]
	public async Task Get_ReturnsReadBooksOfYearAsPending()
	{
		await AddToRead(_alice, "b1");
		await AddTo(_alice, "Wants To Read", "b2");
		await AddToRead(_bob, "b3");

		var shelf = (await _service.GetAsync(_alice, _year)).Data!;

		Assert.Empty(shelf.Placed);
		Assert.Equal(["b1"], shelf.Pending.Select(p => p.Book.ExternalId));
	}

	[Fact]
	public async Task Get_FiltersByYear()
	{
		var item = await AddToRead(_alice, "b1");
		await _db.BookListItems.Where(i => i.Id == item)
			.ExecuteUpdateAsync(s => s.SetProperty(i => i.AddedAt, new DateTime(2020, 5, 1, 0, 0, 0, DateTimeKind.Utc)));

		Assert.Empty((await _service.GetAsync(_alice, _year)).Data!.Pending);
		Assert.Single((await _service.GetAsync(_alice, 2020)).Data!.Pending);
	}

	[Fact]
	public async Task Get_RejectsInvalidYear()
	{
		var result = await _service.GetAsync(_alice, 10);

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Place_MovesBookFromPendingToPlaced()
	{
		var item = await AddToRead(_alice, "b1");

		var result = await _service.PlaceAsync(_alice, new PlaceBookRequest { BookListItemId = item, SlotIndex = 3 });

		Assert.True(result.Succeeded);
		Assert.Equal(3, result.Data!.SlotIndex);
		Assert.Equal("b1", result.Data.Book.ExternalId);
		var shelf = (await _service.GetAsync(_alice, _year)).Data!;
		Assert.Empty(shelf.Pending);
		Assert.Equal([3], shelf.Placed.Select(p => p.SlotIndex));
	}

	[Fact]
	public async Task Place_RejectsBookNotInReadList()
	{
		var item = await AddTo(_alice, "Wants To Read", "b1");

		var result = await _service.PlaceAsync(_alice, new PlaceBookRequest { BookListItemId = item, SlotIndex = 0 });

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Place_RejectsCustomListNamedRead()
	{
		await ListId(_alice, "Read");
		var custom = (await _lists.CreateAsync(_alice, "Read 2")).Data!.Id;
		await _lists.AddBookAsync(_alice, custom, new AddBookRequest { ExternalId = "b1" });
		var item = await _db.BookListItems.Where(i => i.BookListId == custom).Select(i => i.Id).SingleAsync();

		var result = await _service.PlaceAsync(_alice, new PlaceBookRequest { BookListItemId = item, SlotIndex = 0 });

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Place_ReturnsNotFound_ForOtherUsersBook()
	{
		var item = await AddToRead(_bob, "b1");

		var result = await _service.PlaceAsync(_alice, new PlaceBookRequest { BookListItemId = item, SlotIndex = 0 });

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task Place_RejectsTakenSlot()
	{
		await Place(_alice, await AddToRead(_alice, "b1"), 0);
		var second = await AddToRead(_alice, "b2");

		var result = await _service.PlaceAsync(_alice, new PlaceBookRequest { BookListItemId = second, SlotIndex = 0 });

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Place_AllowsSameSlotForDifferentUsers()
	{
		await Place(_alice, await AddToRead(_alice, "b1"), 0);
		var bobs = await AddToRead(_bob, "b1");

		var result = await _service.PlaceAsync(_bob, new PlaceBookRequest { BookListItemId = bobs, SlotIndex = 0 });

		Assert.True(result.Succeeded);
	}

	[Fact]
	public async Task Place_RejectsBookAlreadyOnShelf()
	{
		var item = await AddToRead(_alice, "b1");
		await Place(_alice, item, 0);

		var result = await _service.PlaceAsync(_alice, new PlaceBookRequest { BookListItemId = item, SlotIndex = 1 });

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Theory]
	[InlineData(-1)]
	[InlineData(ShelfRules.MaxSlots)]
	public async Task Place_RejectsSlotOutOfRange(int slot)
	{
		var item = await AddToRead(_alice, "b1");

		var result = await _service.PlaceAsync(_alice, new PlaceBookRequest { BookListItemId = item, SlotIndex = slot });

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Move_ChangesSlot()
	{
		var id = await Place(_alice, await AddToRead(_alice, "b1"), 0);

		var result = await _service.MoveAsync(_alice, id, 5);

		Assert.True(result.Succeeded);
		Assert.Equal(5, result.Data!.SlotIndex);
	}

	[Fact]
	public async Task Move_RejectsTakenSlot()
	{
		await Place(_alice, await AddToRead(_alice, "b1"), 0);
		var id = await Place(_alice, await AddToRead(_alice, "b2"), 1);

		var result = await _service.MoveAsync(_alice, id, 0);

		Assert.Equal(ResultStatus.Failed, result.Status);
	}

	[Fact]
	public async Task Move_ReturnsNotFound_ForOtherUsersPlacement()
	{
		var id = await Place(_bob, await AddToRead(_bob, "b1"), 0);

		var result = await _service.MoveAsync(_alice, id, 1);

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task Remove_ReturnsBookToPending()
	{
		var id = await Place(_alice, await AddToRead(_alice, "b1"), 0);

		var result = await _service.RemoveAsync(_alice, id);

		Assert.True(result.Succeeded);
		var shelf = (await _service.GetAsync(_alice, _year)).Data!;
		Assert.Empty(shelf.Placed);
		Assert.Single(shelf.Pending);
	}

	[Fact]
	public async Task Remove_ReturnsNotFound_ForOtherUsersPlacement()
	{
		var id = await Place(_bob, await AddToRead(_bob, "b1"), 0);

		var result = await _service.RemoveAsync(_alice, id);

		Assert.Equal(ResultStatus.NotFound, result.Status);
	}

	[Fact]
	public async Task RemovingBookFromReadList_DeletesPlacement()
	{
		await Place(_alice, await AddToRead(_alice, "b1"), 0);
		var readId = await ListId(_alice, "Read");
		var bookId = await _db.Books.Where(b => b.ExternalId == "b1").Select(b => b.Id).SingleAsync();

		await _lists.RemoveBookAsync(_alice, readId, bookId);

		Assert.Equal(0, await _db.ShelfPlacements.CountAsync());
	}
}
