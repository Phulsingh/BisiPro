using BisiPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace BisiPro.Infrastructure.Persistence.Configurations
{
    public class AuctionBoliConfiguration
        : IEntityTypeConfiguration<AuctionBoli>
    {
        public void Configure(
            EntityTypeBuilder<AuctionBoli> builder)
        {
            builder.HasKey(x => x.Id);

            builder.Property(x => x.Amount)
                .HasPrecision(18, 2);

            builder.Property(x => x.Raise)
                .HasPrecision(18, 2);

            builder.HasOne(x => x.Auction)
                .WithMany(x => x.Bolis)
                .HasForeignKey(x => x.AuctionId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne(x => x.GroupMember)
                .WithMany()
                .HasForeignKey(x => x.GroupMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            // Two bolis in one auction can never have the same amount
            builder.HasIndex(x => new
            {
                x.AuctionId,
                x.Amount
            })
            .IsUnique();
        }
    }
}
