using System.Text.Json;

namespace MapSite;

/// <summary>Which maps came out together. A batch is closed once it is uploaded; maps made after that are for the next one.</summary>
public class Batches(List<List<string>> closed)
{
    private readonly Dictionary<string, int> _of = closed.SelectMany((maps, i) => maps.Select(map => (map, Batch: i + 1)))
        .ToDictionary(x => x.map, x => x.Batch, StringComparer.OrdinalIgnoreCase);

    public int Next => closed.Count + 1;

    public int Of(string map) => _of.GetValueOrDefault(map, Next);

    public static Batches Read(Folders folders)
    {
        if (!File.Exists(folders.Batches)) return new Batches([]);
        try
        {
            return new Batches(JsonSerializer.Deserialize<List<List<string>>>(File.ReadAllText(folders.Batches)) ?? []);
        }
        catch (Exception e) when (e is JsonException or ArgumentException)
        {
            throw new UserException($"Can't read {folders.Batches}: {e.Message}");
        }
    }

    public void Close(Folders folders, IEnumerable<string> maps) =>
        File.WriteAllText(folders.Batches, JsonSerializer.Serialize(closed.Append(maps.ToList()), new JsonSerializerOptions { WriteIndented = true }) + "\n");
}
