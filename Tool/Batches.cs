using System.Text.Json;

namespace MapSite;

/// <summary>Which maps came out together. A batch is closed once it is uploaded; maps made after that are for the next ones, so many to each.</summary>
public class Batches(List<List<string>> closed)
{
    private const int Size = 50;

    private readonly Dictionary<string, int> _of = closed.SelectMany((maps, i) => maps.Select(map => (map, Batch: i + 1)))
        .ToDictionary(x => x.map, x => x.Batch, StringComparer.OrdinalIgnoreCase);

    public int Next => closed.Count + 1;

    /// <summary>The batch of each of these maps, which are in the order they were made in.</summary>
    public List<int> Of(IEnumerable<string> maps)
    {
        int added = 0;
        return maps.Select(map => _of.TryGetValue(map, out int batch) ? batch : Next + added++ / Size).ToList();
    }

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

    public void Close(Folders folders, IEnumerable<List<string>> batches) =>
        File.WriteAllText(folders.Batches, JsonSerializer.Serialize(closed.Concat(batches), new JsonSerializerOptions { WriteIndented = true }) + "\n");
}
