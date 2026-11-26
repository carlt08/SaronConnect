using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SaronConnect.Application.Common;
using SaronConnect.Domain.Enums;
using SaronConnect.Infrastructure.Identity;
using SaronConnect.Infrastructure.Persistence.Context;

namespace SaronConnect.Infrastructure.Persistence;

public static class DatabaseInitialiser
{
    /// <summary>
    /// Optionally applies pending migrations, then makes sure the roles exist and creates the first administrator
    /// when one is configured. Never deletes or recreates the database.
    /// </summary>
    public static async Task InitialiseDatabaseAsync(this IServiceProvider services, bool applyMigrations)
    {
        await using var scope = services.CreateAsyncScope();
        var provider = scope.ServiceProvider;
        var logger = provider.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(DatabaseInitialiser));
        var db = provider.GetRequiredService<AppDbContext>();

        if (applyMigrations)
        {
            await db.Database.MigrateAsync();
        }
        else if ((await db.Database.GetPendingMigrationsAsync()).Any())
        {
            logger.LogWarning("The database has pending migrations. Apply them with 'dotnet ef database update' before using the API.");
            return;
        }

        await SeedRolesAsync(provider.GetRequiredService<RoleManager<IdentityRole>>());
        await SeedInitialAdministratorAsync(provider, logger);
    }

    private static async Task SeedRolesAsync(RoleManager<IdentityRole> roleManager)
    {
        foreach (var role in Roles.All)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                IdentityErrors.ThrowIfFailed(await roleManager.CreateAsync(new IdentityRole(role)));
            }
        }
    }

    private static async Task SeedInitialAdministratorAsync(IServiceProvider provider, ILogger logger)
    {
        var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
        if ((await userManager.GetUsersInRoleAsync(Roles.Administrator)).Count > 0)
        {
            return;
        }

        var options = provider.GetRequiredService<IOptions<InitialAdminOptions>>().Value;
        if (string.IsNullOrWhiteSpace(options.Email) || string.IsNullOrWhiteSpace(options.Password))
        {
            logger.LogWarning("No administrator exists. Set InitialAdmin:Email and InitialAdmin:Password (user secrets or environment variables) and restart.");
            return;
        }

        var admin = new ApplicationUser
        {
            UserName = options.Email.Trim(),
            Email = options.Email.Trim(),
            EmailConfirmed = true,
            FullName = options.FullName,
            Status = AccountStatus.Active,
            CreatedDate = provider.GetRequiredService<AppClock>().UtcNow
        };
        IdentityErrors.ThrowIfFailed(await userManager.CreateAsync(admin, options.Password));
        IdentityErrors.ThrowIfFailed(await userManager.AddToRoleAsync(admin, Roles.Administrator));
        logger.LogInformation("Initial administrator account created for {Email}. Remove the InitialAdmin password from configuration.", admin.Email);
    }
}
