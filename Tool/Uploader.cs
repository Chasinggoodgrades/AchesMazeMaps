using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using FileSystem = Microsoft.VisualBasic.FileIO.FileSystem;
using RecycleOption = Microsoft.VisualBasic.FileIO.RecycleOption;
using UIOption = Microsoft.VisualBasic.FileIO.UIOption;

namespace MapSite;

public static class Git
{
    /// <summary>"owner/name" on GitHub, or "" while the project isn't there yet.</summary>
    public static string Repo(Folders folders)
    {
        var (code, text) = Run("git", folders.Root, "remote", "get-url", "origin");
        var match = Regex.Match(text.Trim(), @"github\.com[:/]([^/]+/[^/]+?)(\.git)?/?$");
        return code == 0 && match.Success ? match.Groups[1].Value : "";
    }

    /// <summary>What is what it does, for when it fails.</summary>
    public static string Do(Folders folders, string what, params string[] arguments)
    {
        var (code, text) = Run("git", folders.Root, arguments);
        return code == 0 ? text : throw new UserException($"Couldn't {what}:\n{text.Trim()}");
    }

    /// <summary>For git that fails the text is what it said about it.</summary>
    public static (int Code, string Text) Run(string program, string folder, params string[] arguments)
    {
        var start = new ProcessStartInfo(program, arguments) { WorkingDirectory = folder, RedirectStandardOutput = true };
        // Those of other programs show in the window.
        var errors = new StringBuilder();
        if (program == "git")
        {
            start.RedirectStandardError = true;
            start.Environment["GIT_TERMINAL_PROMPT"] = "0"; // there may be nowhere to type a password
        }

        try
        {
            using var process = Process.Start(start)!;
            if (program == "git") process.ErrorDataReceived += (_, e) => errors.AppendLine(e.Data);
            if (program == "git") process.BeginErrorReadLine();
            string text = process.StandardOutput.ReadToEnd();
            process.WaitForExit();
            return (process.ExitCode, process.ExitCode != 0 && errors.Length > 0 ? errors.ToString() : text);
        }
        catch (System.ComponentModel.Win32Exception)
        {
            throw new UserException($"\"{program}\" isn't installed.");
        }
    }
}

/// <summary>Sends maps and zips to the releases on GitHub, but only those that aren't there or have changed.</summary>
public static class Uploader
{
    private const int AtOnce = 10;

    /// <summary>Runs GitHub's own program. What is what it does, for when it fails.</summary>
    private static string Gh(Folders folders, string what, params string[] arguments)
    {
        var (code, text) = Git.Run("gh", folders.Root, arguments);
        return code == 0 ? text : throw new UserException($"Couldn't {what}. See the message above.");
    }

    private static string RepoOf(Folders folders) =>
        Git.Repo(folders) is { Length: > 0 } repo ? repo : throw new UserException("This project isn't on GitHub yet, so there is nowhere to upload to.");

    /// <summary>The number of each release, by its tag.</summary>
    private static Dictionary<string, string> Releases(Folders folders, string repo) =>
        Gh(folders, "read the releases", "api", "--paginate", $"repos/{repo}/releases?per_page=100", "--jq", ".[] | [.id, .tag_name] | @tsv")
            .Split('\n', StringSplitOptions.RemoveEmptyEntries).Select(l => l.Trim().Split('\t')).ToDictionary(l => l[1], l => l[0]);

    private static void Ask(string question)
    {
        Console.Write(question);
        if (Console.ReadLine() == null) throw new UserException("Nothing was done.");
    }

    /// <summary>Takes the maps of all batches off GitHub, and those here to the recycle bin. The next batch is the first again.</summary>
    public static void DeleteAll(Folders folders, bool isSure)
    {
        // GitHub first: when that doesn't work nothing here is gone yet.
        string repo = RepoOf(folders);
        var batches = Releases(folders, repo).Keys.Where(tag => Regex.IsMatch(tag, @"^batch-\d+-")).Order().ToList();
        if (!isSure) Ask($"This deletes {batches.Count} release(s) on GitHub and all maps here. Press Enter to do it, or close this window. ");

        foreach (string tag in batches)
        {
            Console.WriteLine($"Deleting {TitleOf(tag)}");
            Gh(folders, "delete a release", "release", "delete", tag, "-R", repo, "--cleanup-tag", "--yes");
        }

        int maps = 0;
        foreach (string file in Files(folders.Maps).Concat(Files(folders.Info)))
        {
            if (file.EndsWith(".w3x", StringComparison.OrdinalIgnoreCase)) maps++;
            FileSystem.DeleteFile(file, UIOption.OnlyErrorDialogs, RecycleOption.SendToRecycleBin);
        }

        new Batches([]).Close(folders, []);
        // Without maps the list is empty, and no picture or zip belongs to anything.
        Site.Write(folders);
        Console.WriteLine($"{maps} map(s) went to the recycle bin. Commit and push, so the site shows none either.");
    }

    private static string[] Files(string folder) => Directory.Exists(folder) ? Directory.GetFiles(folder, "*", SearchOption.AllDirectories) : [];

    public static void Upload(Folders folders, List<MapFile> maps, List<Asset> assets, bool isSure)
    {
        string repo = RepoOf(folders);
        var there = Releases(folders, repo);

        var batches = Batches.Read(folders);
        var added = maps.Where(m => m.Batch >= batches.Next).GroupBy(m => m.Batch).OrderBy(g => g.Key).ToList();
        if (added.Count > 0)
        {
            foreach (var batch in added) Console.WriteLine($"Batch {batch.Key} is new: {batch.Count()} map(s).");
            Console.WriteLine("Once uploaded anyone can download them, and no more maps are added to them.");
            if (!isSure) Ask("Press Enter to upload, or close this window. ");
        }

        foreach (var release in assets.GroupBy(a => a.Release))
        {
            var known = new Dictionary<string, string>();
            if (there.TryGetValue(release.Key, out var id))
            {
                known = Gh(folders, "read what is there", "api", "--paginate", $"repos/{repo}/releases/{id}/assets?per_page=100", "--jq", ".[] | [.name, .digest] | @tsv")
                    .Split('\n', StringSplitOptions.RemoveEmptyEntries).Select(l => l.TrimEnd('\r').Split('\t')).ToDictionary(l => l[0], l => l[1]);
            }
            else
            {
                Gh(folders, "make a release", "release", "create", release.Key, "-R", repo, "--title", TitleOf(release.Key), "--notes", "Pick maps on the site.");
            }

            var missing = release.Where(a => !known.TryGetValue(Path.GetFileName(a.Path), out var digest) || digest != DigestOf(a.Path)).ToList();
            Console.WriteLine($"{TitleOf(release.Key)}: {missing.Count} of {release.Count()} to upload");
            int done = 0;
            foreach (var some in missing.Chunk(AtOnce))
            {
                Gh(folders, "upload", ["release", "upload", release.Key, "-R", repo, "--clobber", .. some.Select(a => a.Path)]);
                Console.WriteLine($"{TitleOf(release.Key)}: {done += some.Length} of {missing.Count} uploaded");
            }
        }

        if (added.Count > 0) batches.Close(folders, added.Select(b => b.Select(m => m.Name).ToList()));
        Console.WriteLine("All maps are on GitHub.");
    }

    // "batch-1-maze" gives "Batch 1: maze".
    private static string TitleOf(string release)
    {
        var words = release.Split('-', 3);
        return $"Batch {words[1]}: {words[2].Replace('-', ' ')}";
    }

    private static string DigestOf(string path)
    {
        using var file = File.OpenRead(path);
        return "sha256:" + Convert.ToHexStringLower(SHA256.HashData(file));
    }
}
