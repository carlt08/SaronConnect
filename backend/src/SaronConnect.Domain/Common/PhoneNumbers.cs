namespace SaronConnect.Domain.Common;

public static class PhoneNumbers
{
    /// <summary>Reduces a South African number to digits in international form, e.g. "071 555 0101" -> "27715550101".</summary>
    public static string Normalise(string? phone)
    {
        var digits = new string((phone ?? string.Empty).Where(char.IsAsciiDigit).ToArray());
        if (digits.Length == 10 && digits.StartsWith('0'))
        {
            return "27" + digits[1..];
        }
        return digits;
    }
}
