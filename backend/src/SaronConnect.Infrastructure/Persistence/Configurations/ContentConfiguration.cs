using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SaronConnect.Domain.Entities;
using SaronConnect.Infrastructure.Identity;

namespace SaronConnect.Infrastructure.Persistence.Configurations;

public sealed class ProjectConfiguration : IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> b)
    {
        b.ToTable("Projects");
        b.Property(p => p.Id).ValueGeneratedNever();
        b.Ignore(p => p.IsActive);
        b.Property(p => p.Title).HasMaxLength(120).IsRequired();
        b.Property(p => p.Description).HasMaxLength(800).IsRequired();
        b.Property(p => p.Location).HasMaxLength(150).IsRequired();
        b.Property(p => p.ImageUrl).HasMaxLength(500).IsRequired();
        b.HasIndex(p => p.Status);

        b.HasMany(p => p.Milestones).WithOne().HasForeignKey(m => m.ProjectId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(p => p.Updates).WithOne().HasForeignKey(u => u.ProjectId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ProjectMilestoneConfiguration : IEntityTypeConfiguration<ProjectMilestone>
{
    public void Configure(EntityTypeBuilder<ProjectMilestone> b)
    {
        b.ToTable("ProjectMilestones");
        b.Property(m => m.Id).ValueGeneratedNever();
        b.Property(m => m.Title).HasMaxLength(120).IsRequired();
        b.Property(m => m.Description).HasMaxLength(500);
    }
}

public sealed class ProjectUpdateConfiguration : IEntityTypeConfiguration<ProjectUpdate>
{
    public void Configure(EntityTypeBuilder<ProjectUpdate> b)
    {
        b.ToTable("ProjectUpdates");
        b.Property(u => u.Id).ValueGeneratedNever();
        b.Property(u => u.Message).HasMaxLength(500).IsRequired();
    }
}

public sealed class AnnouncementConfiguration : IEntityTypeConfiguration<Announcement>
{
    public void Configure(EntityTypeBuilder<Announcement> b)
    {
        b.ToTable("Announcements");
        b.Property(a => a.Id).ValueGeneratedNever();
        b.Property(a => a.Title).HasMaxLength(120).IsRequired();
        b.Property(a => a.Summary).HasMaxLength(200).IsRequired();
        b.Property(a => a.Body).HasMaxLength(3000).IsRequired();
        b.Property(a => a.ImageUrl).HasMaxLength(500);
        b.HasIndex(a => new { a.IsPublished, a.PublishedDate });
    }
}

public sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> b)
    {
        // No foreign key to users: audit history must survive account deletion.
        b.ToTable("AuditLogs");
        b.Property(a => a.Id).ValueGeneratedNever();
        b.Property(a => a.UserId).HasMaxLength(450);
        b.Property(a => a.UserName).HasMaxLength(120).IsRequired();
        b.Property(a => a.Action).HasMaxLength(60).IsRequired();
        b.Property(a => a.EntityType).HasMaxLength(60).IsRequired();
        b.Property(a => a.EntityId).HasMaxLength(60).IsRequired();
        b.Property(a => a.Summary).HasMaxLength(500).IsRequired();
        b.HasIndex(a => a.Timestamp);
        b.HasIndex(a => new { a.EntityType, a.EntityId });
    }
}

public sealed class SiteSettingsConfiguration : IEntityTypeConfiguration<SiteSettings>
{
    public void Configure(EntityTypeBuilder<SiteSettings> b)
    {
        b.ToTable("SiteSettings");
        b.HasKey(s => s.Id);
        b.Property(s => s.Id).ValueGeneratedNever();
        b.Property(s => s.MunicipalReportingUrl).HasMaxLength(500).IsRequired();
        b.Property(s => s.CouncillorName).HasMaxLength(80).IsRequired();
        b.Property(s => s.CouncillorTitle).HasMaxLength(100).IsRequired();
        b.Property(s => s.CouncillorWard).HasMaxLength(80).IsRequired();
        b.Property(s => s.CouncillorEmail).HasMaxLength(120).IsRequired();
        b.Property(s => s.CouncillorPhone).HasMaxLength(40).IsRequired();
        b.Property(s => s.OfficeAddress).HasMaxLength(200).IsRequired();
        b.Property(s => s.OfficeHours).HasMaxLength(120).IsRequired();

        // The single settings row. Contact details are placeholders until the councillor enters real ones.
        b.HasData(new
        {
            Id = SiteSettings.SingletonId,
            MunicipalReportingUrl = "https://www.drakenstein.gov.za/sites/dw/SitePages/SeeClickFix.aspx",
            CouncillorAssistanceEnabled = true,
            CouncillorName = "Ward Councillor",
            CouncillorTitle = "Ward Councillor",
            CouncillorWard = "To be confirmed",
            CouncillorEmail = "to-be-confirmed@example.invalid",
            CouncillorPhone = "To be confirmed",
            OfficeAddress = "To be confirmed",
            OfficeHours = "To be confirmed",
            NotifyNewCase = true,
            NotifyOverdueFollowUp = true,
            NotifyWeeklySummary = false,
            UpdatedDate = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc)
        });
    }
}

public sealed class OutboundMessageConfiguration : IEntityTypeConfiguration<OutboundMessage>
{
    public void Configure(EntityTypeBuilder<OutboundMessage> b)
    {
        b.ToTable("OutboundMessages");
        b.Property(m => m.Id).ValueGeneratedNever();
        b.Property(m => m.Recipient).HasMaxLength(256).IsRequired();
        b.Property(m => m.Subject).HasMaxLength(200).IsRequired();
        b.Property(m => m.Body).HasMaxLength(4000).IsRequired();
        b.Property(m => m.LastError).HasMaxLength(500);
        b.HasIndex(m => new { m.Status, m.NextAttemptDate });
        // No foreign key: deleting a case must not fail because a message about it is still queued.
        b.HasIndex(m => m.CaseId);
    }
}

public sealed class ApplicationUserConfiguration : IEntityTypeConfiguration<ApplicationUser>
{
    public void Configure(EntityTypeBuilder<ApplicationUser> b)
    {
        b.Property(u => u.FullName).HasMaxLength(80).IsRequired();
        b.Property(u => u.Ward).HasMaxLength(80);
    }
}
