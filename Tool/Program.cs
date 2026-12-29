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
            Site.Write(folders);
            Uploader.Upload(folders);
            return 0;
        default:
            Console.WriteLine("add [maps or folders]   puts maps on the site and makes the zips");
            Console.WriteLine("upload                  sends what GitHub doesn't have yet");
            return 1;
    }
}
catch (UserException e)
{
    Console.Error.WriteLine(e.Message);
    return 1;
}
