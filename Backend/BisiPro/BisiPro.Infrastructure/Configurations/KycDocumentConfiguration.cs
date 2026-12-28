using BisiPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace BisiPro.Infrastructure.Persistence.Configurations
{
    public class KycDocumentConfiguration
        : IEntityTypeConfiguration<KycDocument>
    {
        public void Configure(
            EntityTypeBuilder<KycDocument> builder)
        {
            builder.HasKey(x => x.Id);

            builder.Property(x => x.StoredFileName)
                .IsRequired()
                .HasMaxLength(100);

            builder.Property(x => x.ContentType)
                .IsRequired()
                .HasMaxLength(50);

            builder.Property(x => x.RejectionReason)
                .HasMaxLength(500);

            builder.HasOne(x => x.User)
                .WithOne()
                .HasForeignKey<KycDocument>(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            // One document per user
            builder.HasIndex(x => x.UserId)
                .IsUnique();
        }
    }
}
