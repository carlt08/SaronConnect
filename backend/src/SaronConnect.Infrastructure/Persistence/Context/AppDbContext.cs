using Microsoft.Data.Sqlite;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SaronConnect.Application.Common;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;
using SaronConnect.Infrastructure.Identity;
using SaronConnect.Infrastructure.Persistence.Configurations;

namespace SaronConnect.Infrastructure.Persistence.Context;

/// <summary>
/// The provider-neutral model. Each database provider has a small derived context
/// (<see cref="SqliteAppDbContext"/>, <see cref="PostgresAppDbContext"/>) so each can keep its own migrations.
/// </summary>
public abstract class AppDbContext(DbContextOptions options) : IdentityDbContext<ApplicationUser>(options), IUnitOfWork
{
    public DbSet<Case> Cases => Set<Case>();
    public DbSet<CaseUpdate> CaseUpdates => Set<CaseUpdate>();
    public DbSet<CaseNote> CaseNotes => Set<CaseNote>();
    public DbSet<CaseActivity> CaseActivities => Set<CaseActivity>();
    public DbSet<CaseAttachment> CaseAttachments => Set<CaseAttachment>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<ProjectMilestone> ProjectMilestones => Set<ProjectMilestone>();
    public DbSet<ProjectUpdate> ProjectUpdates => Set<ProjectUpdate>();
    public DbSet<Announcement> Announcements => Set<Announcement>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<SiteSettings> SiteSettings => Set<SiteSettings>();
    public DbSet<OutboundMessage> OutboundMessages => Set<OutboundMessage>();

    async Task IUnitOfWork.SaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            throw new UniqueConstraintException("A record with the same unique value already exists.", ex);
        }
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(CaseConfiguration).Assembly);
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // All instants are stored in UTC and read back as UTC on every provider.
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();

        // Enums are stored as readable text rather than numbers, which keeps the data understandable
        // and lets new enum members be added without renumbering.
        configurationBuilder.Properties<CaseCategory>().HaveConversion<string>().HaveMaxLength(40);
        configurationBuilder.Properties<CaseStatus>().HaveConversion<string>().HaveMaxLength(40);
        configurationBuilder.Properties<CasePriority>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<ContactMethod>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<CaseActivityType>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<ProjectCategory>().HaveConversion<string>().HaveMaxLength(40);
        configurationBuilder.Properties<ProjectStatus>().HaveConversion<string>().HaveMaxLength(40);
        configurationBuilder.Properties<MilestoneStatus>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<AnnouncementCategory>().HaveConversion<string>().HaveMaxLength(40);
        configurationBuilder.Properties<AnnouncementPriority>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<AccountStatus>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<MessageChannel>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<MessageStatus>().HaveConversion<string>().HaveMaxLength(20);
    }

    private static bool IsUniqueViolation(DbUpdateException ex) => ex.InnerException switch
    {
        SqliteException sqlite => sqlite.SqliteExtendedErrorCode is 2067 or 1555, // UNIQUE / PRIMARY KEY
        PostgresException postgres => postgres.SqlState == PostgresErrorCodes.UniqueViolation,
        _ => false
    };
}

public sealed class SqliteAppDbContext(DbContextOptions<SqliteAppDbContext> options) : AppDbContext(options);

public sealed class PostgresAppDbContext(DbContextOptions<PostgresAppDbContext> options) : AppDbContext(options);
