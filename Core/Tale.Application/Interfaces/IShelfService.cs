using Tale.Application.Common;
using Tale.Application.DTOs.Shelf;

namespace Tale.Application.Interfaces
{
	public interface IShelfService
	{
		Task<Result<ShelfDto>> GetAsync(string userId, int year); // o yılın raftaki ve rafa yerleşmeyi bekleyen kitapları
		Task<Result<ShelfPlacementDto>> PlaceAsync(string userId, PlaceBookRequest request);
		Task<Result<ShelfPlacementDto>> MoveAsync(string userId, int placementId, int slotIndex);
		Task<Result<bool>> RemoveAsync(string userId, int placementId); // raftan indirir, kitap Read listesinde kalır
	}
}
