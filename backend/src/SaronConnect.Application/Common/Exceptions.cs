namespace SaronConnect.Application.Common;

// The API translates these into Problem Details responses (see ApiExceptionHandler).

/// <summary>404. Also used when a user may not know that a record exists.</summary>
public class NotFoundException(string message = "The requested record was not found.") : Exception(message);

/// <summary>403. The user is signed in but not allowed to perform the action.</summary>
public class ForbiddenException(string message = "You do not have permission to perform this action.") : Exception(message);

/// <summary>401. The action requires the user to sign in.</summary>
public class AuthenticationRequiredException(string message = "Please sign in to continue.") : Exception(message);

/// <summary>409. The action is not possible in the current state (for example a feature is switched off).</summary>
public class OperationNotAllowedException(string message) : Exception(message);

/// <summary>Raised by the persistence layer when a unique value (such as a case reference) is already taken.</summary>
public class UniqueConstraintException(string message, Exception? inner = null) : Exception(message, inner);
