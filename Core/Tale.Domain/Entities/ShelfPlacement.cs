namespace Tale.Domain.Entities
{
	public class ShelfPlacement
	{
		public int Id { get; set; }

		public string UserId { get; set; } = null!;

		public int BookListItemId { get; set; }
		public BookListItem BookListItem { get; set; } = null!;

		public int Year { get; set; }

		public int SlotIndex { get; set; }

		public DateTime PlacedAt { get; set; } = DateTime.UtcNow;
	}
}
