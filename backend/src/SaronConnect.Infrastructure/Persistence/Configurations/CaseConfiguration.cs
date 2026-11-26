using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SaronConnect.Domain.Entities;
using SaronConnect.Infrastructure.Identity;

namespace SaronConnect.Infrastructure.Persistence.Configurations;

// Keys are generated in code (Guid v7), so EF is told not to expect database-generated values.
// This also lets EF recognise new child rows added to an existing case as inserts.

public sealed class CaseConfiguration : IEntityTypeConfiguration<Case>
{
    public void Configure(EntityTypeBuilder<Case> b)
    {
        b.ToTable("Cases");
        b.Property(c => c.Id).ValueGeneratedNever();
        b.Ignore(c => c.IsClosed);
        b.Ignore(c => c.IsNew);

        b.Property(c => c.ReferenceNumber).HasMaxLength(20).IsRequired();
        b.HasIndex(c => c.ReferenceNumber).IsUnique();
        b.HasIndex(c => new { c.ReferenceYear, c.ReferenceSequence }).IsUnique();

        b.Property(c => c.Title).HasMaxLength(100).IsRequired();
        b.Property(c => c.Description).HasMaxLength(1000).IsRequired();
        b.Property(c => c.Location).HasMaxLength(200).IsRequired();
        b.Property(c => c.Ward).HasMaxLength(80).IsRequired();

        b.Property(c => c.ResidentId).HasMaxLength(450);
        b.Property(c => c.ResidentFullName).HasMaxLength(80).IsRequired();
        b.Property(c => c.ResidentPhone).HasMaxLength(30).IsRequired();
        b.Property(c => c.ResidentPhoneDigits).HasMaxLength(20).IsRequired();
        b.Property(c => c.ResidentEmail).HasMaxLength(120);
        b.Property(c => c.ConsentVersion).HasMaxLength(20).IsRequired();

        b.Property(c => c.AssignedCouncillorId).HasMaxLength(450);
        b.Property(c => c.AssignedCouncillorName).HasMaxLength(80);
        b.Property(c => c.MunicipalReferenceNumber).HasMaxLength(40);
        b.Property(c => c.MunicipalFeedback).HasMaxLength(1000);

        b.HasIndex(c => c.Ward);
        b.HasIndex(c => c.Status);
        b.HasIndex(c => c.CreatedDate);
        b.HasIndex(c => c.ResidentId);

        // Deleting a user keeps their cases; the link is simply cleared.
        b.HasOne<ApplicationUser>().WithMany().HasForeignKey(c => c.ResidentId).OnDelete(DeleteBehavior.SetNull);
        b.HasOne<ApplicationUser>().WithMany().HasForeignKey(c => c.AssignedCouncillorId).OnDelete(DeleteBehavior.SetNull);

        b.HasMany(c => c.Updates).WithOne().HasForeignKey(u => u.CaseId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(c => c.Notes).WithOne().HasForeignKey(n => n.CaseId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(c => c.Activities).WithOne().HasForeignKey(a => a.CaseId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(c => c.Attachments).WithOne().HasForeignKey(a => a.CaseId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class CaseUpdateConfiguration : IEntityTypeConfiguration<CaseUpdate>
{
    public void Configure(EntityTypeBuilder<CaseUpdate> b)
    {
        b.ToTable("CaseUpdates");
        b.Property(u => u.Id).ValueGeneratedNever();
        b.Property(u => u.Message).HasMaxLength(1000).IsRequired();
        b.Property(u => u.CreatedByUserId).HasMaxLength(450);
        b.Property(u => u.CreatedByName).HasMaxLength(120).IsRequired();
        b.HasIndex(u => new { u.CaseId, u.CreatedDate });
    }
}

public sealed class CaseNoteConfiguration : IEntityTypeConfiguration<CaseNote>
{
    public void Configure(EntityTypeBuilder<CaseNote> b)
    {
        b.ToTable("CaseNotes");
        b.Property(n => n.Id).ValueGeneratedNever();
        b.Property(n => n.Note).HasMaxLength(1000).IsRequired();
        b.Property(n => n.CreatedByUserId).HasMaxLength(450);
        b.Property(n => n.CreatedByName).HasMaxLength(120).IsRequired();
    }
}

public sealed class CaseActivityConfiguration : IEntityTypeConfiguration<CaseActivity>
{
    public void Configure(EntityTypeBuilder<CaseActivity> b)
    {
        b.ToTable("CaseActivities");
        b.Property(a => a.Id).ValueGeneratedNever();
        b.Property(a => a.Text).HasMaxLength(300).IsRequired();
        b.Property(a => a.ActorUserId).HasMaxLength(450);
        b.Property(a => a.ActorName).HasMaxLength(120).IsRequired();
        b.HasIndex(a => a.CreatedDate);
    }
}

public sealed class CaseAttachmentConfiguration : IEntityTypeConfiguration<CaseAttachment>
{
    public void Configure(EntityTypeBuilder<CaseAttachment> b)
    {
        b.ToTable("CaseAttachments");
        b.Property(a => a.Id).ValueGeneratedNever();
        b.Property(a => a.FileName).HasMaxLength(120).IsRequired();
        b.Property(a => a.ContentType).HasMaxLength(60).IsRequired();
        b.Property(a => a.StorageKey).HasMaxLength(100).IsRequired();
    }
}
