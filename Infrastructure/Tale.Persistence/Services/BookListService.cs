using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Tale.Application.Interfaces;
using Tale.Application.DTOs.Lists;
using Tale.Domain.Entities;
using Tale.Persistence.Context;
using Tale.Application.Common;
using Microsoft.EntityFrameworkCore;

namespace Tale.Persistence.Services
{
	public class BookListService : IBookListService
	{
		private readonly AppDbContext _db;
		private readonly IBookService _bookService;

		public BookListService(AppDbContext db, IBookService bookService)
		{
			_db = db;
			_bookService = bookService;
		}
		
		public async Task CreateDefaultListsAsync(string userId)
		{
			var now = DateTime.UtcNow;
			_db.BookLists.AddRange(
				new BookList{UserId = userId, Name = "Wants To Read", IsDefault = true, CreatedAt = now},
				new BookList { UserId = userId, Name = "Read", IsDefault = true, CreatedAt = now });
			await _db.SaveChangesAsync();
		}

		public async Task<Result<List<BookListDto>>> GetUserListsAsync(string userId)
		{
			var lists = await _db.BookLists.AsNoTracking()
				.Where(l => l.UserId == userId)
				.OrderByDescending(l => l.IsDefault).ThenBy(l => l.CreatedAt).ThenBy(l => l.Id)
				.Select(l => new BookListDto
				{
					Id = l.Id,
					Name = l.Name,
					IsDefault = l.IsDefault,
					BookCount = l.BookListItems.Count,
					CreatedAt = l.CreatedAt
				})
				.ToListAsync();
			return Result<List<BookListDto>>.Ok(lists);
		}

		public async Task<Result<BookListDetailDto>> GetListDetailAsync(string userId, int listId)
		{
			var list = await _db.BookLists.AsNoTracking()
				.Where(l => l.Id == listId && l.UserId == userId)
				.Select(l => new BookListDetailDto
				{
					Id = l.Id,
					Name = l.Name,
					IsDefault = l.IsDefault,
					Books = l.BookListItems
					.OrderByDescending(i => i.AddedAt)
					.Select(i => new BookDto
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

					}).ToList()

				}).FirstOrDefaultAsync();
			return list is null

	            ? Result<BookListDetailDto>.NotFound("Liste bulunamadı.")
				: Result<BookListDetailDto>.Ok(list);
		}

		public async Task<Result<BookListDto>> CreateAsync(string userId, string name)
		{
			name = name.Trim();
			if (name.Length == 0) return Result<BookListDto>.Fail("Liste adı boş olamaz.");


			var exists =await _db.BookLists
				.AnyAsync(l => l.UserId  == userId && l.Name.ToLower() == name.ToLowerInvariant());
			if (exists) return Result<BookListDto>.Fail("Bu isimde bir listen zaten var.");

			var list = new BookList { UserId = userId, Name = name,IsDefault = false, CreatedAt = DateTime.UtcNow };
			_db.BookLists.Add(list);
			await _db.SaveChangesAsync();

			return Result<BookListDto>.Ok(ToDto(list, 0));
		}

		public async Task<Result<BookListDto>> RenameAsync(string userId, int listId, string name)
		{
			name = name.Trim();
			if (name.Length == 0) return Result<BookListDto>.Fail("Liste adı boş olamaz.");

			var list = await _db.BookLists.FirstOrDefaultAsync(l => l.Id == listId && l.UserId == userId);
			if (list == null) return Result<BookListDto>.NotFound("Liste bulunamadı.");
			if (list.IsDefault) return Result<BookListDto>.Fail("Varsayılan listelerin ismi değiştirilemez");

			var exist =await _db.BookLists
				.AnyAsync(l => l.UserId  == userId && l.Id != listId && l.Name.ToLower() == name.ToLowerInvariant()); //şu an işlem yaptığımız listid dışında aynı isimde bir liste var mı kontrolü
			if (exist) return Result<BookListDto>.Fail("Bu isimde bir listen zaten var.");
			list.Name = name;
			await _db.SaveChangesAsync();

			var count =await _db.BookListItems.CountAsync(i => i.BookListId == listId); 
			return Result<BookListDto>.Ok(ToDto(list, count));
		}

		public async Task<Result<bool>> DeleteAsync(string userId, int listId)
		{
			var list = await _db.BookLists.FirstOrDefaultAsync(l => l.Id == listId && l.UserId == userId);     //FirstOrDefaultAsync() => verilen koşula uyan ilk kaydı getir
			if (list is null) return Result<bool>.NotFound("Liste bulunamadı");
			if (list.IsDefault) return Result<bool>.Fail("Varsayılan listeler silinemez");

			_db.BookLists.Remove(list); // BookListItems cascade ile silinir
			await _db.SaveChangesAsync();

			return Result<bool>.Ok(true);
		}
		public async Task<Result<BookDto>> AddBookAsync(string userId, int listId, AddBookRequest request)
		{
			var list = await _db.BookLists.FirstOrDefaultAsync(l => l.Id == listId && l.UserId == userId);
			if (list is null) return Result<BookDto>.NotFound("Liste bulunamadı.");

			// Kitap yerelde yoksa Google'dan çekip kaydet
			var book = await _db.Books.FirstOrDefaultAsync(b => b.ExternalId == request.ExternalId);
			if (book is null)
			{
				var detail = await _bookService.GetDetailAsync(request.ExternalId);
				if (!detail.Succeeded)
					return detail.Status == ResultStatus.NotFound
						? Result<BookDto>.NotFound("Kitap bulunamadı.")
						: Result<BookDto>.Unavailable(detail.Errors.FirstOrDefault() ?? "Kitap servisine ulaşılamıyor.");

				var d = detail.Data!;
				book = new Book
				{
					ExternalId = d.ExternalId,
					Title = d.Title,
					Authors = d.Authors,
					Description = d.Description,
					CoverUrl = d.CoverUrl,
					Category = d.Category,
					PageCount = d.PageCount,
					PublishedDate = d.PublishedDate
				};
				_db.Books.Add(book);
				await _db.SaveChangesAsync();   // book.Id oluşsun
			}

			var already = await _db.BookListItems.AnyAsync(i => i.BookListId == listId && i.BookId == book.Id);
			if (already) return Result<BookDto>.Fail("Bu kitap zaten listede.");

			var item = new BookListItem { BookListId = listId, BookId = book.Id, AddedAt = DateTime.UtcNow };
			_db.BookListItems.Add(item);
			await _db.SaveChangesAsync();

			return Result<BookDto>.Ok(new BookDto
			{
				Id = book.Id,
				ExternalId = book.ExternalId,
				Title = book.Title,
				Authors = book.Authors,
				Description = book.Description,
				CoverUrl = book.CoverUrl,
				Category = book.Category,
				PageCount = book.PageCount,
				PublishedDate = book.PublishedDate,
				AddedAt = item.AddedAt
			});
		}
		public async Task<Result<bool>> RemoveBookAsync(string userId, int listId, int bookId)
		{
			var owns = await _db.BookLists.AnyAsync(l => l.Id == listId && l.UserId == userId);
			if (!owns) return Result<bool>.NotFound("Liste bulunamadı.");

			var item = await _db.BookListItems.FirstOrDefaultAsync(i => i.BookListId == listId && i.BookId == bookId);
			if (item is null) return Result<bool>.NotFound("Kitap bu listede değil.");

			_db.BookListItems.Remove(item);
			await _db.SaveChangesAsync();
			return Result<bool>.Ok(true);
		}

		private static BookListDto ToDto(BookList l, int count) => new()
		{
			Id = l.Id,
			Name = l.Name,
			IsDefault = l.IsDefault,
			BookCount = count,
			CreatedAt = l.CreatedAt
		};
	}
}
