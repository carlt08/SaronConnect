using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SaronConnect.API.Configuration;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Users;
using SaronConnect.Application.Interfaces.Services;

namespace SaronConnect.API.Controllers;

/// <summary>User administration. Administrators only.</summary>
[ApiController]
[Route("api/users")]
[Produces("application/json")]
[Authorize(Policy = Policies.Administrator)]
public sealed class UsersController(IUserService users) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<UserResponse>> List([FromQuery] UserListQuery query, CancellationToken cancellationToken) =>
        users.ListAsync(query, cancellationToken);

    [HttpGet("{id}")]
    public Task<UserResponse> Get(string id, CancellationToken cancellationToken) => users.GetAsync(id, cancellationToken);

    [HttpPost]
    [ProducesResponseType<UserResponse>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Create(CreateUserRequest request, CancellationToken cancellationToken)
    {
        var created = await users.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    public Task<UserResponse> Update(string id, UpdateUserRequest request, CancellationToken cancellationToken) =>
        users.UpdateAsync(id, request, cancellationToken);

    [HttpPatch("{id}/status")]
    public Task<UserResponse> SetStatus(string id, UpdateUserStatusRequest request, CancellationToken cancellationToken) =>
        users.SetStatusAsync(id, request, cancellationToken);

    [HttpPatch("{id}/role")]
    public Task<UserResponse> SetRole(string id, UpdateUserRoleRequest request, CancellationToken cancellationToken) =>
        users.SetRoleAsync(id, request, cancellationToken);
}
