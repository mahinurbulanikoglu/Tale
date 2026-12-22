using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Tale.Domain.Entities;
using Tale.Persistence.Identity;

namespace Tale.Persistence.Configurations
{
	public class ShelfPlacementConfiguration : IEntityTypeConfiguration<ShelfPlacement>
	{
		public void Configure(EntityTypeBuilder<ShelfPlacement> builder)
		{
			builder.HasKey(x => x.Id);
			builder.Property(x => x.UserId).IsRequired();

			// Kitap Read listesinden çıkarılınca raftaki yeri de silinir
			builder.HasOne(x => x.BookListItem).WithOne()
				.HasForeignKey<ShelfPlacement>(x => x.BookListItemId)
				.OnDelete(DeleteBehavior.Cascade);

			// Kullanıcı silinince kayıtlar liste -> kitap zinciriyle zaten silinir
			builder.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);

			builder.HasIndex(x => new { x.UserId, x.Year, x.SlotIndex }).IsUnique();
		}
	}
}
