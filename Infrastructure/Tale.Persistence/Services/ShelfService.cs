using Microsoft.EntityFrameworkCore;
using Tale.Application.Common;
using Tale.Application.DTOs.Lists;
using Tale.Application.DTOs.Shelf;
using Tale.Application.Interfaces;
using Tale.Domain.Entities;
using Tale.Persistence.Context;

namespace Tale.Persistence.Services
{
	public class ShelfService : IShelfService
	{
		private const string ReadListName = "Read";
		private readonly AppDbContext _db;

		public ShelfService(AppDbContext db) => _db = db;

		public async Task<Result<ShelfDto>> GetAsync(string userId, int year)
		{
			if (year < 1900 || year > 2999) return Result<ShelfDto>.Fail("Geçersiz yıl.");

			var from = new DateTime(year, 1, 1, 0, 0, 0, DateTimeKind.Utc);
			var to = from.AddYears(1);

			var placed = await _db.ShelfPlacements.AsNoTracking()
				.Include(p => p.BookListItem).ThenInclude(i => i.Book)
				.Where(p => p.UserId == userId && p.Year == year)
				.OrderBy(p => p.SlotIndex)
				.ToListAsync();

			var pending = await ReadItems(userId)
				.Include(i => i.Book)
				.Where(i => i.AddedAt >= from && i.AddedAt < to)
				.Where(i => !_db.ShelfPlacements.Any(p => p.BookListItemId == i.Id))
				.OrderBy(i => i.AddedAt)
				.ToListAsync();

			return Result<ShelfDto>.Ok(new ShelfDto
			{
				Year = year,
				Placed = placed.Select(ToDto).ToList(),
				Pending = pending.Select(i => new PendingShelfBookDto { BookListItemId = i.Id, Book = ToBookDto(i) }).ToList()
			});
		}

		public async Task<Result<ShelfPlacementDto>> PlaceAsync(string userId, PlaceBookRequest request)
		{
			if (!IsValidSlot(request.SlotIndex)) return Result<ShelfPlacementDto>.Fail("Geçersiz raf yeri.");

			var item = await _db.BookListItems
				.Include(i => i.BookList)
				.Include(i => i.Book)
				.FirstOrDefaultAsync(i => i.Id == request.BookListItemId && i.BookList.UserId == userId);
			if (item is null) return Result<ShelfPlacementDto>.NotFound("Kitap bulunamadı.");
			if (!IsReadList(item.BookList)) return Result<ShelfPlacementDto>.Fail("Yalnızca Read listesindeki kitaplar rafa konabilir.");

			if (await _db.ShelfPlacements.AnyAsync(p => p.BookListItemId == item.Id))
				return Result<ShelfPlacementDto>.Fail("Bu kitap zaten rafta.");

			var year = item.AddedAt.Year;
			if (await IsSlotTaken(userId, year, request.SlotIndex))
				return Result<ShelfPlacementDto>.Fail("Bu raf yeri dolu.");

			var placement = new ShelfPlacement
			{
				UserId = userId,
				BookListItemId = item.Id,
				BookListItem = item,
				Year = year,
				SlotIndex = request.SlotIndex,
				PlacedAt = DateTime.UtcNow
			};
			_db.ShelfPlacements.Add(placement);
			await _db.SaveChangesAsync();

			return Result<ShelfPlacementDto>.Ok(ToDto(placement));
		}

		public async Task<Result<ShelfPlacementDto>> MoveAsync(string userId, int placementId, int slotIndex)
		{
			if (!IsValidSlot(slotIndex)) return Result<ShelfPlacementDto>.Fail("Geçersiz raf yeri.");

			var placement = await _db.ShelfPlacements
				.Include(p => p.BookListItem).ThenInclude(i => i.Book)
				.FirstOrDefaultAsync(p => p.Id == placementId && p.UserId == userId);
			if (placement is null) return Result<ShelfPlacementDto>.NotFound("Raf kaydı bulunamadı.");

			if (placement.SlotIndex != slotIndex)
			{
				if (await IsSlotTaken(userId, placement.Year, slotIndex))
					return Result<ShelfPlacementDto>.Fail("Bu raf yeri dolu.");

				placement.SlotIndex = slotIndex;
				await _db.SaveChangesAsync();
			}

			return Result<ShelfPlacementDto>.Ok(ToDto(placement));
		}

		public async Task<Result<bool>> RemoveAsync(string userId, int placementId)
		{
			var placement = await _db.ShelfPlacements.FirstOrDefaultAsync(p => p.Id == placementId && p.UserId == userId);
			if (placement is null) return Result<bool>.NotFound("Raf kaydı bulunamadı.");

			_db.ShelfPlacements.Remove(placement);
			await _db.SaveChangesAsync();
			return Result<bool>.Ok(true);
		}

		private IQueryable<BookListItem> ReadItems(string userId) =>
			_db.BookListItems.AsNoTracking()
				.Where(i => i.BookList.UserId == userId && i.BookList.IsDefault && i.BookList.Name == ReadListName);

		private Task<bool> IsSlotTaken(string userId, int year, int slotIndex) =>
			_db.ShelfPlacements.AnyAsync(p => p.UserId == userId && p.Year == year && p.SlotIndex == slotIndex);

		private static bool IsValidSlot(int slotIndex) => slotIndex >= 0 && slotIndex < ShelfRules.MaxSlots;

		private static bool IsReadList(BookList list) => list.IsDefault && list.Name == ReadListName;

		private static ShelfPlacementDto ToDto(ShelfPlacement p) => new()
		{
			Id = p.Id,
			SlotIndex = p.SlotIndex,
			BookListItemId = p.BookListItemId,
			Book = ToBookDto(p.BookListItem)
		};

		private static BookDto ToBookDto(BookListItem i) => new()
		{
			Id = i.Book.Id,
			ExternalId = i.Book.ExternalId,
			Title = i.Book.Title,
			Authors = i.Book.Authors,
			Description = i.Book.Description,
			CoverUrl = i.Book.CoverUrl,
			Category = i.Book.Category,
			PageCount = i.Book.PageCount,
			PublishedDate = i.Book.PublishedDate,
			AddedAt = i.AddedAt
		};
	}
}
