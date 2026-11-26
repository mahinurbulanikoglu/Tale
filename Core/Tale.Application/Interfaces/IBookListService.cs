using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Tale.Application.Common;
using Tale.Application.DTOs.Lists;

namespace Tale.Application.Interfaces
{
	public interface IBookListService
	{
		Task CreateDefaultListsAsync(string userId);//varsayılan listeleri oluştur
		Task<Result<List<BookListDto>>> GetUserListsAsync(string userId);//kullanıcının oluşturduğu kitap listelerini getir
		Task<Result<BookListDetailDto>> GetListDetailAsync(string userId, int listId); //listenin detayları ve içerisindeki kitapları getir
		Task<Result<BookListDto>> CreateAsync(string userId, string name); // yeni kitap listesi oluştur

		Task<Result<BookListDto>> RenameAsync(string userId, int listId, string name); //kullanıcı listenin ismini yeniden girer
		Task<Result<bool>> DeleteAsync(string userId, int listId); //kullanıcı liste siler
		Task<Result<BookDto>> AddBookAsync(string userId, int listId, AddBookRequest request); //kullanıcı listeye kitap ekler
		Task<Result<bool>> RemoveBookAsync (string userId, int listId, int bookId); //kullanıcı listeden kitabı kaldırır
	}
}
