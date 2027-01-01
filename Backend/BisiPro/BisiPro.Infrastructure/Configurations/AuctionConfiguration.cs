using BisiPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace BisiPro.Infrastructure.Persistence.Configurations
{
    public class AuctionConfiguration
        : IEntityTypeConfiguration<Auction>
    {
        public void Configure(
            EntityTypeBuilder<Auction> builder)
        {
            builder.HasKey(x => x.Id);

            builder.Property(x => x.PotAmount)
                .HasPrecision(18, 2);

            builder.Property(x => x.MinimumRaise)
                .HasPrecision(18, 2);

            builder.Property(x => x.WinningAmount)
                .HasPrecision(18, 2);

            // An update only succeeds when nobody changed the auction
            // since it was loaded.
            builder.Property(x => x.Version)
                .IsConcurrencyToken();

            builder.HasOne(x => x.Group)
                .WithMany()
                .HasForeignKey(x => x.GroupId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(x => x.WinnerMember)
                .WithMany()
                .HasForeignKey(x => x.WinnerMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            // One auction per group and cycle. A cancelled one (5) does not
            // count, so it can be run again.
            builder.HasIndex(x => new
            {
                x.GroupId,
                x.CycleNumber
            })
            .IsUnique()
            .HasFilter("[Status] <> 5");

            // A member can win only once in a group
            builder.HasIndex(x => x.WinnerMemberId)
                .IsUnique()
                .HasFilter("[WinnerMemberId] IS NOT NULL");

            // Used by the timer to find the live auctions
            builder.HasIndex(x => x.Status);
        }
    }
}
