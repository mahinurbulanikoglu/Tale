using System.ComponentModel.DataAnnotations;
using Tale.Application.DTOs.Lists;

namespace Tale.Application.DTOs.Shelf
{
	public static class ShelfRules
	{
		public const int MaxSlots = 200;
	}

	public class ShelfDto
	{
		public int Year { get; set; }
		public List<ShelfPlacementDto> Placed { get; set; } = new();
		public List<PendingShelfBookDto> Pending { get; set; } = new();
	}

	public class ShelfPlacementDto
	{
		public int Id { get; set; }
		public int SlotIndex { get; set; }
		public int BookListItemId { get; set; }
		public BookDto Book { get; set; } = null!;
	}

	public class PendingShelfBookDto
	{
		public int BookListItemId { get; set; }
		public BookDto Book { get; set; } = null!;
	}

	public class PlaceBookRequest
	{
		[Range(1, int.MaxValue)]
		public int BookListItemId { get; set; }

		[Range(0, ShelfRules.MaxSlots - 1)]
		public int SlotIndex { get; set; }
	}

	public class MoveBookRequest
	{
		[Range(0, ShelfRules.MaxSlots - 1)]
		public int SlotIndex { get; set; }
	}
}
