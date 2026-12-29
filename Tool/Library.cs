using System.Text.Json;

namespace MapSite;

/// <summary>What the generator saves about a map.</summary>
public record MapInfo(string Title, string Kind, string Difficulty, int Number, int Checkpoints, Dictionary<string, int> Has);

public record MapFile(string Path, MapInfo Info)
{
    public string Name => System.IO.Path.GetFileName(Path);
    public string Base => System.IO.Path.GetFileNameWithoutExtension(Path);
}

/// <summary>The maps folder: each map with what is in it (.json) and its picture (.png) beside it.</summary>
public static class Library
{
    public static readonly string[] Kinds = ["Maze", "Mix", "Slide"];
    public static readonly string[] Difficulties = ["Easy", "Normal", "Hard"];

    private static readonly JsonSerializerOptions Json = new() { PropertyNameCaseInsensitive = true };

    public static void Add(Folders folders, IEnumerable<string> from)
    {
        Directory.CreateDirectory(folders.Maps);
        int added = 0;
        var unknown = new List<string>();
        foreach (var map in from.SelectMany(MapsIn).Distinct(StringComparer.OrdinalIgnoreCase))
        {
            string name = Path.GetFileNameWithoutExtension(map);
            if (InfoFolders(folders, map).FirstOrDefault(f => File.Exists(Path.Combine(f, name + ".json")) && File.Exists(Path.Combine(f, name + ".png"))) is not { } info)
            {
                unknown.Add(name);
                continue;
            }

            if (Path.GetFullPath(map) == Path.Combine(folders.Maps, Path.GetFileName(map))) continue;
            // The map goes last, for only one that has the other two counts as there.
            foreach (var file in new[] { Path.Combine(info, name + ".json"), Path.Combine(info, name + ".png"), map })
            {
                File.Copy(file, Path.Combine(folders.Maps, Path.GetFileName(file)), true);
            }

            added++;
        }

        Console.WriteLine($"{added} map(s) added.");
        if (unknown.Count > 0)
        {
            Console.WriteLine($"{unknown.Count} left out, because nothing was saved about what is in them (built before the generator did that):");
            foreach (var name in unknown) Console.WriteLine($"  {name}");
        }
    }

    public static List<MapFile> Load(Folders folders)
    {
        if (!Directory.Exists(folders.Maps)) return [];
        var maps = new List<MapFile>();
        foreach (var path in Directory.GetFiles(folders.Maps, "*.w3x"))
        {
            string info = Path.ChangeExtension(path, ".json");
            if (!File.Exists(info) || !File.Exists(Path.ChangeExtension(path, ".png")))
            {
                throw new UserException($"{path} has no .json and .png beside it. Add it with add-maps.cmd, or delete it.");
            }

            MapInfo? read;
            try
            {
                read = JsonSerializer.Deserialize<MapInfo>(File.ReadAllText(info), Json);
            }
            catch (JsonException e)
            {
                throw new UserException($"Can't read {info}: {e.Message}");
            }

            if (read is not { Title: not null, Has: not null } || !Kinds.Contains(read.Kind) || !Difficulties.Contains(read.Difficulty))
            {
                throw new UserException($"{info} doesn't say what kind of map it is.");
            }

            maps.Add(new MapFile(path, read));
        }

        return maps.OrderBy(m => m.Info.Number).ThenBy(m => m.Name, StringComparer.Ordinal).ToList();
    }

    private static IEnumerable<string> MapsIn(string path)
    {
        if (Directory.Exists(path)) return Directory.EnumerateFiles(path, "*.w3x", SearchOption.AllDirectories);
        if (File.Exists(path) && path.EndsWith(".w3x", StringComparison.OrdinalIgnoreCase)) return [path];
        throw new UserException($"Not a map or a folder: {path}");
    }

    // Beside the map, or in the folder that info-folder.txt names.
    private static IEnumerable<string> InfoFolders(Folders folders, string map)
    {
        yield return Path.GetDirectoryName(Path.GetFullPath(map))!;
        string setting = Path.Combine(folders.Root, "info-folder.txt");
        if (File.Exists(setting)) yield return Path.GetFullPath(File.ReadAllText(setting).Trim(), folders.Root);
    }
}
