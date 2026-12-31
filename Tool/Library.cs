using System.Globalization;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace MapSite;

/// <summary>What the generator saves about a map. Tiles is the average from one checkpoint to the next; the first maps came without it.
/// Date is the day that it was built, which this tool adds. Core is the version of the map code in it, and Maze is the same for two builds of one maze;
/// maps from before 2026-12-31 have neither.</summary>
public record MapInfo(string Title, string Kind, string Difficulty, int Number, DateOnly? Date, int Checkpoints, int? Tiles, int? Patrols, Dictionary<string, int> Has,
    string? Core = null, string? Maze = null);

public record MapFile(string Path, MapInfo Info, int Batch)
{
    public string Name => System.IO.Path.GetFileName(Path);
    public string Base => System.IO.Path.GetFileNameWithoutExtension(Path);
    /// <summary>Its picture to look at closely, in the folder with what is in the maps. It goes to GitHub with the map, as the site
    /// may take up no more than 1 GB. The first maps came without it.</summary>
    public string LargePicture => Base + "-large.png";
}

/// <summary>The maps folder, which has the maps by kind and difficulty.</summary>
public static class Library
{
    public static readonly string[] Kinds = ["Maze", "Mix", "Slide"];
    /// <summary>The generator makes easy maps too, but the site has none.</summary>
    public static readonly string[] Difficulties = ["Normal", "Hard", "Nightmare"];

    private static readonly JsonSerializerOptions Json = new() { PropertyNameCaseInsensitive = true };
    private static readonly JsonSerializerOptions Indented = new() { WriteIndented = true, Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    /// <summary>Copies in maps from elsewhere. Those from the generator are in the folder already.</summary>
    public static void Add(Folders folders, IEnumerable<string> from)
    {
        Directory.CreateDirectory(folders.Maps);
        Directory.CreateDirectory(folders.Info);
        int added = 0;
        foreach (var map in from.SelectMany(MapsIn).Distinct(StringComparer.OrdinalIgnoreCase))
        {
            if (Path.GetFullPath(map).StartsWith(folders.Maps + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) continue;

            string beside = Path.GetDirectoryName(Path.GetFullPath(map))!, name = Path.GetFileNameWithoutExtension(map);
            if ((ReadInfo(beside, name) ?? ReadInfo(folders.Info, name)) is not { } info)
            {
                Console.WriteLine($"Left out, as nothing is saved about what is in it, or it is an easy one: {name}");
                continue;
            }

            foreach (var file in new[] { name + ".json", name + ".png", name + "-large.png" })
            {
                if (File.Exists(Path.Combine(beside, file))) File.Copy(Path.Combine(beside, file), Path.Combine(folders.Info, file), true);
            }

            string to = Path.Combine(folders.Maps, info.Kind, info.Difficulty);
            Directory.CreateDirectory(to);
            File.Copy(map, Path.Combine(to, Path.GetFileName(map)), true);
            added++;
        }

        if (added > 0) Console.WriteLine($"{added} map(s) copied in.");
    }

    public static List<MapFile> Load(Folders folders)
    {
        if (!Directory.Exists(folders.Maps)) return [];
        var batches = Batches.Read(folders);
        var found = new List<(string Path, MapInfo Info)>();
        foreach (var path in Directory.GetFiles(folders.Maps, "*.w3x", SearchOption.AllDirectories))
        {
            if (ReadInfo(folders.Info, Path.GetFileNameWithoutExtension(path)) is { } info)
            {
                found.Add((path, info.Date != null ? info : info with { Date = SaveDate(folders.Info, path) }));
            }
            else
            {
                Console.WriteLine($"Left out, as nothing is saved about what is in it, or it is an easy one: {Path.GetFileName(path)}");
            }
        }

        // A maze that was built again, with newer map code say, takes the place of the one before.
        foreach (var builds in found.Where(m => m.Info.Maze != null).GroupBy(m => m.Info.Maze).Where(g => g.Count() > 1).ToList())
        {
            var newest = builds.MaxBy(m => m.Info.Number);
            foreach (var old in builds.Where(m => m != newest))
            {
                Console.WriteLine($"Left out, as {Path.GetFileName(newest.Path)} is a newer build of it: {Path.GetFileName(old.Path)}");
                found.Remove(old);
            }
        }

        found = found.OrderBy(m => m.Info.Number).ThenBy(m => Path.GetFileName(m.Path), StringComparer.Ordinal).ToList();
        var maps = found.Zip(batches.Of(found.Select(m => Path.GetFileName(m.Path))), (m, batch) => new MapFile(m.Path, m.Info, batch)).ToList();
        if (maps.GroupBy(m => m.Name, StringComparer.OrdinalIgnoreCase).FirstOrDefault(g => g.Count() > 1) is { } twice)
        {
            throw new UserException($"There is more than one {twice.Key} in the maps folder.");
        }

        return maps;
    }

    // Kept with what is in the map, as the file may get another date when it is copied or downloaded.
    private static DateOnly SaveDate(string folder, string map)
    {
        var date = DateOnly.FromDateTime(File.GetLastWriteTime(map));
        string path = Path.Combine(folder, Path.GetFileNameWithoutExtension(map) + ".json");
        var info = JsonNode.Parse(File.ReadAllText(path))!.AsObject();
        info["date"] = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        File.WriteAllText(path, info.ToJsonString(Indented));
        return date;
    }

    private static MapInfo? ReadInfo(string folder, string name)
    {
        string path = Path.Combine(folder, name + ".json");
        if (!File.Exists(path) || !File.Exists(Path.Combine(folder, name + ".png"))) return null;

        MapInfo? info;
        try
        {
            info = JsonSerializer.Deserialize<MapInfo>(File.ReadAllText(path), Json);
        }
        catch (JsonException e)
        {
            throw new UserException($"Can't read {path}: {e.Message}");
        }

        if (info?.Difficulty == "Easy") return null;
        return info is { Title: not null, Has: not null } && Kinds.Contains(info.Kind) && Difficulties.Contains(info.Difficulty)
            ? info : throw new UserException($"{path} doesn't say what kind of map it is.");
    }

    private static IEnumerable<string> MapsIn(string path)
    {
        if (Directory.Exists(path)) return Directory.EnumerateFiles(path, "*.w3x", SearchOption.AllDirectories);
        if (File.Exists(path) && path.EndsWith(".w3x", StringComparison.OrdinalIgnoreCase)) return [path];
        throw new UserException($"Not a map or a folder: {path}");
    }
}
