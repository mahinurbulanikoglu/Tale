using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Tale.Persistence.Context;
using Tale.Persistence.Identity;

namespace Tale.UnitTests.Fakes;

public sealed class SqliteDb : IDisposable
{
	private readonly SqliteConnection _connection = new("DataSource=:memory:");

	public SqliteDb()
	{
		_connection.Open();
		using var db = CreateContext();
		db.Database.EnsureCreated();
	}

	public AppDbContext CreateContext() =>
		new(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(_connection).Options);

	public string AddUser(string userName)
	{
		using var db = CreateContext();
		var user = new AppUser { UserName = userName, Email = $"{userName}@test.local" };
		db.Users.Add(user);
		db.SaveChanges();
		return user.Id;
	}

	public void Dispose() => _connection.Dispose();
}
