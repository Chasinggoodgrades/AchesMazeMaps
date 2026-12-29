namespace MapSite;

/// <summary>Something the person running this can put right.</summary>
public class UserException(string message) : Exception(message);

public record Folders(string Root)
{
    public string Maps => Path.Combine(Root, "maps");
    public string Zips => Path.Combine(Root, "zips");
    /// <summary>What the site shows: maps.json and the pictures.</summary>
    public string SiteData => Path.Combine(Root, "site", "public");
    public string Pictures => Path.Combine(SiteData, "pics");

    public static Folders Find()
    {
        for (var at = new DirectoryInfo(AppContext.BaseDirectory); at != null; at = at.Parent)
        {
            if (File.Exists(Path.Combine(at.FullName, "site", "package.json"))) return new Folders(at.FullName);
        }

        throw new UserException("Can't find the site folder.");
    }
}
