using System.Diagnostics;
using System.Security.Cryptography;
using System.Text.RegularExpressions;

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

    public static (int Code, string Text) Run(string program, string folder, params string[] arguments)
    {
        var start = new ProcessStartInfo(program, arguments) { WorkingDirectory = folder, RedirectStandardOutput = true };
        // Its errors show in the window, but for git not knowing of a remote.
        if (program == "git") start.RedirectStandardError = true;
        try
        {
            using var process = Process.Start(start)!;
            if (program == "git") process.ErrorDataReceived += (_, _) => { };
            if (program == "git") process.BeginErrorReadLine();
            string text = process.StandardOutput.ReadToEnd();
            process.WaitForExit();
            return (process.ExitCode, text);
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

    public static void Upload(Folders folders, List<MapFile> maps, List<Asset> assets)
    {
        string repo = Git.Repo(folders);
        if (repo == "") throw new UserException("This project isn't on GitHub yet, so there is nowhere to upload to.");

        string Gh(string what, params string[] arguments)
        {
            var (code, text) = Git.Run("gh", folders.Root, arguments);
            return code == 0 ? text : throw new UserException($"Couldn't {what}. See the message above.");
        }

        var there = Gh("read the releases", "api", "--paginate", $"repos/{repo}/releases?per_page=100", "--jq", ".[] | [.id, .tag_name] | @tsv")
            .Split('\n', StringSplitOptions.RemoveEmptyEntries).Select(l => l.Trim().Split('\t')).ToDictionary(l => l[1], l => l[0]);

        var batches = Batches.Read(folders);
        var added = maps.Where(m => m.Batch >= batches.Next).GroupBy(m => m.Batch).OrderBy(g => g.Key).ToList();
        if (added.Count > 0)
        {
            foreach (var batch in added) Console.WriteLine($"Batch {batch.Key} is new: {batch.Count()} map(s).");
            Console.WriteLine("Once uploaded anyone can download them, and no more maps are added to them.");
            Console.Write("Press Enter to upload, or close this window. ");
            if (Console.ReadLine() == null) throw new UserException("Not uploaded.");
        }

        foreach (var release in assets.GroupBy(a => a.Release))
        {
            var known = new Dictionary<string, string>();
            if (there.TryGetValue(release.Key, out var id))
            {
                known = Gh("read what is there", "api", "--paginate", $"repos/{repo}/releases/{id}/assets?per_page=100", "--jq", ".[] | [.name, .digest] | @tsv")
                    .Split('\n', StringSplitOptions.RemoveEmptyEntries).Select(l => l.TrimEnd('\r').Split('\t')).ToDictionary(l => l[0], l => l[1]);
            }
            else
            {
                Gh("make a release", "release", "create", release.Key, "-R", repo, "--title", TitleOf(release.Key), "--notes", "Pick maps on the site.");
            }

            var missing = release.Where(a => !known.TryGetValue(Path.GetFileName(a.Path), out var digest) || digest != DigestOf(a.Path)).ToList();
            Console.WriteLine($"{TitleOf(release.Key)}: {missing.Count} of {release.Count()} to upload");
            int done = 0;
            foreach (var some in missing.Chunk(AtOnce))
            {
                Gh("upload", ["release", "upload", release.Key, "-R", repo, "--clobber", .. some.Select(a => a.Path)]);
                Console.WriteLine($"  {done += some.Length} of {missing.Count}");
            }
        }

        if (added.Count > 0) batches.Close(folders, added.Select(b => b.Select(m => m.Name).ToList()));
        Console.WriteLine("All there. Commit and push, so the site shows it.");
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
