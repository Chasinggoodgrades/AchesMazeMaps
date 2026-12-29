using MapSite;

try
{
    var folders = Folders.Find();
    switch (args.FirstOrDefault())
    {
        case "add":
            Library.Add(folders, args.Skip(1));
            Site.Write(folders);
            return 0;
        case "upload":
            var (maps, assets) = Site.Write(folders);
            Uploader.Upload(folders, maps, assets);
            return 0;
        default:
            Console.WriteLine("add [maps or folders]   makes the zips and the list for the site, with these maps copied in");
            Console.WriteLine("upload                  sends what GitHub doesn't have yet");
            return 1;
    }
}
catch (UserException e)
{
    Console.Error.WriteLine(e.Message);
    return 1;
}
