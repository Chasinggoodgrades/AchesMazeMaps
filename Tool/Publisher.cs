namespace MapSite;

/// <summary>Commits and pushes the list of maps with their pictures, after which GitHub builds the site anew. Nothing else is committed.</summary>
public static class Publisher
{
    private static readonly string[] Ours = ["batches.json", "site/public"];

    /// <summary>The list may need changes to the site that only are on this computer, and then it couldn't be built.</summary>
    public static void Check(Folders folders)
    {
        if (Git.Do(folders, "look at what has changed", "status", "--porcelain", "--", "site", ".github", ":!site/public").Trim() != "")
        {
            throw new UserException("Nothing was uploaded: the site has changes of its own that aren't committed yet. Commit and push those first, then upload.");
        }

        string branch = Git.Do(folders, "see which branch this is", "branch", "--show-current").Trim();
        if (branch != "main") throw new UserException($"Nothing was uploaded: the site is built from the branch main, and this is \"{branch}\".");
    }

    public static void Push(Folders folders, List<MapFile> maps)
    {
        Git.Do(folders, "add the list of maps", ["add", "--", .. Ours]);
        // Tells by its code whether there is anything.
        if (Git.Run("git", folders.Root, ["diff", "--cached", "--quiet", "--", .. Ours]).Code != 0)
        {
            string message = maps.Count == 0 ? "No maps" : $"Maps up to batch {maps.Max(m => m.Batch)}";
            Git.Do(folders, "commit the list of maps", ["commit", "-m", message, "--", .. Ours]);
        }

        Console.WriteLine("Pushing the list of maps...");
        Git.Do(folders, "push. The maps are on GitHub, but the site doesn't show them yet", "push", "origin", "main");
        Console.WriteLine("Pushed. The site shows the maps in a few minutes.");
    }
}
