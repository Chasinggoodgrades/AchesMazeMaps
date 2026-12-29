using System.IO.Compression;
using System.Text.Encodings.Web;
using System.Text.Json;

namespace MapSite;

/// <summary>A file that goes to GitHub, and the release that it is in.</summary>
public record Asset(string Path, string Release);

/// <summary>Makes the zips, and maps.json which tells the site what there is (read by site/src/data/catalog.ts).</summary>
public static class Site
{
    // GitHub takes files under 2 GB, and up to 1000 of them in a release.
    private const long LargestZip = 1_900_000_000;
    private const int MostInRelease = 900;
    private const string ZipRelease = "zips";

    private static readonly JsonSerializerOptions Json = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase, Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    // Without a kind or difficulty it has those of every kind or difficulty.
    private record Pack(string? Kind, string? Difficulty, int Count, List<PackFile> Files);
    private record PackFile(string File, long Size);

    public static void Write(Folders folders)
    {
        var maps = Library.Load(folders);
        Directory.CreateDirectory(folders.Pictures);
        Directory.CreateDirectory(folders.Zips);

        var packs = new List<Pack>();
        void AddPack(string? kind, string? difficulty, string name)
        {
            var inIt = maps.Where(m => (kind == null || m.Info.Kind == kind) && (difficulty == null || m.Info.Difficulty == difficulty)).ToList();
            if (inIt.Count > 0) packs.Add(new Pack(kind, difficulty, inIt.Count, Zip(folders, name, inIt)));
        }

        AddPack(null, null, "All-Maps");
        foreach (var kind in Library.Kinds)
        {
            AddPack(kind, null, $"All-{kind}");
            foreach (var difficulty in Library.Difficulties) AddPack(kind, difficulty, $"All-{kind}-{difficulty}");
        }

        var releases = ReleasesOf(maps);
        var data = new
        {
            zipRelease = ZipRelease,
            maps = maps.Select(m => new
            {
                file = m.Name, pic = m.Base + ".png", release = releases[m], size = new FileInfo(m.Path).Length,
                m.Info.Title, m.Info.Kind, m.Info.Difficulty, m.Info.Number, m.Info.Checkpoints, m.Info.Has
            }),
            packs
        };

        foreach (var map in maps) File.Copy(Path.ChangeExtension(map.Path, ".png"), Path.Combine(folders.Pictures, map.Base + ".png"), true);
        File.WriteAllText(Path.Combine(folders.SiteData, "maps.json"), JsonSerializer.Serialize(data, Json) + "\n");

        // Pictures and zips of maps that are gone.
        var pictures = maps.Select(m => m.Base + ".png").ToHashSet(StringComparer.OrdinalIgnoreCase);
        var zips = packs.SelectMany(p => p.Files).Select(f => f.File).ToHashSet(StringComparer.OrdinalIgnoreCase);
        foreach (var old in Directory.GetFiles(folders.Pictures, "*.png").Where(f => !pictures.Contains(Path.GetFileName(f)))) File.Delete(old);
        foreach (var old in Directory.GetFiles(folders.Zips, "All-*.zip").Where(f => !zips.Contains(Path.GetFileName(f)))) File.Delete(old);
        Console.WriteLine($"The site has {maps.Count} map(s) and {zips.Count} zip(s).");
    }

    public static List<Asset> Assets(Folders folders)
    {
        var maps = Library.Load(folders);
        var releases = ReleasesOf(maps);
        return maps.Select(m => new Asset(m.Path, releases[m]))
            .Concat(Directory.GetFiles(folders.Zips, "All-*.zip").Select(z => new Asset(z, ZipRelease))).ToList();
    }

    // By number, so that a map stays in its release as others are added.
    private static Dictionary<MapFile, string> ReleasesOf(List<MapFile> maps) => maps.GroupBy(m => m.Info.Kind)
        .SelectMany(kind => kind.Select((map, i) => (map, Release: kind.Key.ToLowerInvariant() + (i < MostInRelease ? "" : $"-{i / MostInRelease + 1}"))))
        .ToDictionary(x => x.map, x => x.Release);

    /// <summary>One zip, or parts if it would be too large. Left as it is when the same maps are already in it.</summary>
    private static List<PackFile> Zip(Folders folders, string name, List<MapFile> maps)
    {
        var parts = new List<List<MapFile>> { new() };
        long size = 0;
        foreach (var map in maps)
        {
            long length = new FileInfo(map.Path).Length;
            if (size + length > LargestZip && parts[^1].Count > 0)
            {
                parts.Add([]);
                size = 0;
            }

            parts[^1].Add(map);
            size += length;
        }

        return parts.Select((part, i) =>
        {
            string file = parts.Count == 1 ? $"{name}.zip" : $"{name}-Part-{i + 1}.zip", path = Path.Combine(folders.Zips, file);
            if (!Holds(path, part))
            {
                Console.WriteLine($"Making {file} ({part.Count} map{(part.Count == 1 ? "" : "s")})");
                string unfinished = path + ".tmp";
                File.Delete(unfinished);
                using (var zip = ZipFile.Open(unfinished, ZipArchiveMode.Create))
                {
                    // Maps are packed already, so packing them again would only take time.
                    foreach (var map in part) zip.CreateEntryFromFile(map.Path, EntryOf(map), CompressionLevel.NoCompression);
                }

                File.Move(unfinished, path, true);
            }

            return new PackFile(file, new FileInfo(path).Length);
        }).ToList();
    }

    private static string EntryOf(MapFile map) => $"{map.Info.Kind}/{map.Info.Difficulty}/{map.Name}";

    private static bool Holds(string path, List<MapFile> maps)
    {
        if (!File.Exists(path)) return false;
        try
        {
            using var zip = ZipFile.OpenRead(path);
            var made = File.GetLastWriteTimeUtc(path);
            var inside = zip.Entries.ToDictionary(e => e.FullName, e => e.Length);
            return inside.Count == maps.Count && maps.All(m => inside.TryGetValue(EntryOf(m), out long length) && length == new FileInfo(m.Path).Length
                && File.GetLastWriteTimeUtc(m.Path) <= made);
        }
        catch (InvalidDataException)
        {
            return false;
        }
    }
}
