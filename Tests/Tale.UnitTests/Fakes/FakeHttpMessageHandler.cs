using System.Net;
using System.Text;

namespace Tale.UnitTests.Fakes;

public class FakeHttpMessageHandler(HttpStatusCode status, string body = "{}") : HttpMessageHandler
{
	public List<Uri> Requests { get; } = [];

	protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
	{
		Requests.Add(request.RequestUri!);
		return Task.FromResult(new HttpResponseMessage(status)
		{
			Content = new StringContent(body, Encoding.UTF8, "application/json")
		});
	}
}
