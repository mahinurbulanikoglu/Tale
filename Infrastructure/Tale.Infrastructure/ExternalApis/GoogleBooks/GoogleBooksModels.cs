namespace Tale.Infrastructure.ExternalApis.GoogleBooks;

internal class GoogleVolumesResponse
{
	public int TotalItems { get; set; }
	public List<GoogleVolume>? Items { get; set; }
}

internal class GoogleVolume
{
	public string Id { get; set; } = string.Empty;
	public GoogleVolumeInfo? VolumeInfo { get; set; }
}

internal class GoogleVolumeInfo
{
	public string? Title { get; set; }
	public List<string>? Authors { get; set; }
	public string? Description { get; set; }
	public string? PublishedDate { get; set; }
	public int? PageCount { get; set; }
	public List<string>? Categories { get; set; }
	public GoogleImageLinks? ImageLinks { get; set; }
}

internal class GoogleImageLinks
{
	public string? Thumbnail { get; set; }
	public string? SmallThumbnail { get; set; }
}