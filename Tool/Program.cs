using MapSite;

try
{
    var folders = Folders.Find();
    // The generator window asks by itself.
    bool isSure = args.Contains("--yes");
    switch (args.FirstOrDefault())
    {
        case "add":
            Library.Add(folders, args.Skip(1));
            Site.Write(folders);
            return 0;
        case "upload":
            bool isPushed = args.Contains("--push");
            if (isPushed) Publisher.Check(folders);
            var (maps, assets) = Site.Write(folders);
            Uploader.Upload(folders, maps, assets, isSure);
            if (isPushed) Publisher.Push(folders, maps);
            else Console.WriteLine("Commit and push, so the site shows it.");
            return 0;
        case "delete-all":
            Uploader.DeleteAll(folders, isSure);
            return 0;
        default:
            Console.WriteLine("add [maps or folders]   makes the zips and the list for the site, with these maps copied in");
            Console.WriteLine("upload                  sends what GitHub doesn't have yet; with --push the site then shows it");
            Console.WriteLine("delete-all              takes every map off GitHub and this computer, so that the next batch is the first");
            return 1;
    }
}
catch (Exception e) when (e is UserException or IOException or UnauthorizedAccessException or OperationCanceledException)
{
    Console.Error.WriteLine(e.Message);
    return 1;
}
