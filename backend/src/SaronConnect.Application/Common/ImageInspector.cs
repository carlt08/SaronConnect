namespace SaronConnect.Application.Common;

/// <summary>Identifies image files by their content (magic bytes), never by the name or the type the client claims.</summary>
public static class ImageInspector
{
    public sealed record ImageType(string ContentType, string Extension);

    private static readonly ImageType Jpeg = new("image/jpeg", ".jpg");
    private static readonly ImageType Png = new("image/png", ".png");
    private static readonly ImageType Webp = new("image/webp", ".webp");

    public static ImageType? Detect(ReadOnlySpan<byte> content)
    {
        if (content.Length >= 3 && content[0] == 0xFF && content[1] == 0xD8 && content[2] == 0xFF)
        {
            return Jpeg;
        }
        if (content.Length >= 8 && content[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
        {
            return Png;
        }
        if (content.Length >= 12 && content[..4].SequenceEqual("RIFF"u8) && content[8..12].SequenceEqual("WEBP"u8))
        {
            return Webp;
        }
        return null;
    }

    /// <summary>Accepts plain base64 or a data URL ("data:image/jpeg;base64,...").</summary>
    public static byte[]? DecodeBase64(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var comma = value.IndexOf(',');
        var payload = value.StartsWith("data:", StringComparison.OrdinalIgnoreCase) && comma > 0 ? value[(comma + 1)..] : value;
        try
        {
            return Convert.FromBase64String(payload.Trim());
        }
        catch (FormatException)
        {
            return null;
        }
    }

    /// <summary>Removes any path and unsafe characters from a client-supplied file name (used for display only).</summary>
    public static string SafeDisplayName(string? fileName)
    {
        var name = Path.GetFileName(fileName ?? string.Empty);
        var cleaned = new string(name.Where(c => char.IsLetterOrDigit(c) || c is '.' or '-' or '_' or ' ').ToArray()).Trim();
        if (cleaned.Length == 0) cleaned = "photo";
        return cleaned.Length > 100 ? cleaned[..100] : cleaned;
    }
}
