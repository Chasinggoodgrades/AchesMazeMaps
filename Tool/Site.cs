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

    private static readonly JsonSerializerOptions Json = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase, Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    // Without a kind or difficulty it has those of every kind or difficulty.
    private record Pack(int Batch, string? Kind, string? Difficulty, string Release, int Count, List<PackFile> Files);
    private record PackFile(string File, long Size);

    /// <summary>Gives back the maps on the site, and all files that have to be on GitHub for it.</summary>
    public static (List<MapFile> Maps, List<Asset> Assets) Write(Folders folders)
    {
        var maps = Library.Load(folders);
        Directory.CreateDirectory(folders.Pictures);
        Directory.CreateDirectory(folders.Zips);

        bool HasLarge(MapFile map) => File.Exists(Path.Combine(folders.Info, map.LargePicture));

        var packs = maps.GroupBy(m => m.Batch).OrderBy(g => g.Key).SelectMany(batch => PacksOf(folders, batch.Key, batch.ToList())).ToList();
        var releases = ReleasesOf(maps);
        var data = new
        {
            maps = maps.Select(m => new
            {
                file = m.Name, pic = m.Base + ".png", large = HasLarge(m) ? new { file = m.LargePicture, release = PicturesOf(m) } : null, release = releases[m], size = new FileInfo(m.Path).Length, m.Batch,
                m.Info.Title, m.Info.Kind, m.Info.Difficulty, m.Info.Number, m.Info.Date, m.Info.Checkpoints, m.Info.Tiles, m.Info.Patrols, m.Info.Core, m.Info.Maze, m.Info.Has
            }),
            packs
        };

        foreach (var map in maps)
        {
            File.Copy(Path.Combine(folders.Info, map.Base + ".png"), Path.Combine(folders.Pictures, map.Base + ".png"), true);
        }

        File.WriteAllText(Path.Combine(folders.SiteData, "maps.json"), JsonSerializer.Serialize(data, Json) + "\n");

        // Pictures and zips of maps that are gone.
        var pictures = maps.Select(m => m.Base + ".png").ToHashSet(StringComparer.OrdinalIgnoreCase);
        var zips = packs.SelectMany(p => p.Files).Select(f => f.File).ToHashSet(StringComparer.OrdinalIgnoreCase);
        foreach (var old in Directory.GetFiles(folders.Pictures, "*.png").Where(f => !pictures.Contains(Path.GetFileName(f)))) File.Delete(old);
        // Large ones were part of the site once.
        if (Directory.Exists(folders.OldLargePictures)) Directory.Delete(folders.OldLargePictures, true);
        foreach (var old in Directory.GetFiles(folders.Zips, "Batch-*.zip").Where(f => !zips.Contains(Path.GetFileName(f)))) File.Delete(old);
        foreach (var batch in maps.GroupBy(m => m.Batch).OrderBy(g => g.Key))
        {
            Console.WriteLine($"Batch {batch.Key}: {batch.Count()} map(s), {batch.Sum(m => new FileInfo(m.Path).Length) / 1e6:0} MB");
        }

        if (maps.Count == 0) Console.WriteLine("There are no maps.");

        // Maps before their pictures and the zips of them.
        return (maps, maps.Select(m => new Asset(m.Path, releases[m]))
            .Concat(maps.Where(HasLarge).Select(m => new Asset(Path.Combine(folders.Info, m.LargePicture), PicturesOf(m))))
            .Concat(packs.SelectMany(p => p.Files.Select(f => new Asset(Path.Combine(folders.Zips, f.File), p.Release)))).ToList());
    }

    private static string PicturesOf(MapFile map) => $"batch-{map.Batch}-pictures";

    private static List<Pack> PacksOf(Folders folders, int batch, List<MapFile> maps)
    {
        var packs = new List<Pack>();
        void Add(string? kind, string? difficulty, string name)
        {
            var inIt = maps.Where(m => (kind == null || m.Info.Kind == kind) && (difficulty == null || m.Info.Difficulty == difficulty)).ToList();
            if (inIt.Count > 0) packs.Add(new Pack(batch, kind, difficulty, $"batch-{batch}-zips", inIt.Count, Zip(folders, $"Batch-{batch}-{name}", inIt)));
        }

        Add(null, null, "All-Maps");
        foreach (var kind in Library.Kinds)
        {
            Add(kind, null, $"All-{kind}");
            foreach (var difficulty in Library.Difficulties) Add(kind, difficulty, $"All-{kind}-{difficulty}");
        }

        return packs;
    }

    // By number, so that a map stays in its release as others are added.
    private static Dictionary<MapFile, string> ReleasesOf(List<MapFile> maps) => maps.GroupBy(m => (m.Batch, m.Info.Kind))
        .SelectMany(g => g.Select((map, i) => (map, Release: $"batch-{g.Key.Batch}-{g.Key.Kind.ToLowerInvariant()}" + (i < MostInRelease ? "" : $"-{i / MostInRelease + 1}"))))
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
