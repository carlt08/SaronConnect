using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SaronConnect.API.Configuration;
using SaronConnect.Application.DTOs.Settings;
using SaronConnect.Application.Interfaces.Services;

namespace SaronConnect.API.Controllers;

[ApiController]
[Route("api/settings")]
[Produces("application/json")]
public sealed class SettingsController(ISettingsService settings) : ControllerBase
{
    /// <summary>Public settings and the councillor's public profile.</summary>
    [HttpGet]
    [AllowAnonymous]
    public Task<SettingsResponse> Get(CancellationToken cancellationToken) => settings.GetAsync(cancellationToken);

    /// <summary>Municipal reporting URL and the councillor-assistance switch.</summary>
    [HttpPut]
    [Authorize(Policy = Policies.Administrator)]
    public Task<SettingsResponse> Update(UpdateSettingsRequest request, CancellationToken cancellationToken) =>
        settings.UpdateAsync(request, cancellationToken);

    [HttpPut("councillor-profile")]
    [Authorize(Policy = Policies.Staff)]
    public Task<SettingsResponse> UpdateCouncillorProfile(UpdateCouncillorProfileRequest request, CancellationToken cancellationToken) =>
        settings.UpdateCouncillorProfileAsync(request, cancellationToken);
}
