namespace MapSite;

/// <summary>Something the person running this can put right.</summary>
public class UserException(string message) : Exception(message);

public record Folders(string Root)
{
    public string Maps => Path.Combine(Root, "maps");
    /// <summary>What is in each map (.json) and its picture (.png), by the name of the map.</summary>
    public string Info => Path.Combine(Root, "info");
    public string Zips => Path.Combine(Root, "zips");
    /// <summary>Which maps each batch has.</summary>
    public string Batches => Path.Combine(Root, "batches.json");
    /// <summary>What the site shows: maps.json and the pictures.</summary>
    public string SiteData => Path.Combine(Root, "site", "public");
    public string Pictures => Path.Combine(SiteData, "pics");
    public string OldLargePictures => Path.Combine(Pictures, "large");

    public static Folders Find()
    {
        for (var at = new DirectoryInfo(AppContext.BaseDirectory); at != null; at = at.Parent)
        {
            if (File.Exists(Path.Combine(at.FullName, "site", "package.json"))) return new Folders(at.FullName);
        }

        throw new UserException("Can't find the site folder.");
    }
}
