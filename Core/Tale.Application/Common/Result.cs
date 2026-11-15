using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Tale.Application.Common
{
	public class Result<T>
	{
		public bool Succeeded { get; private set; }
		public T? Data { get; private set; }
		public List<string> Errors { get; private set; } = new();

		public static Result<T> Ok(T data) => new() { Succeeded = true, Data = data };
		public static Result<T> Fail(params string[] errors) => new() { Succeeded = false, Errors = errors.ToList() };
		public static Result<T> Fail(IEnumerable<string> errors) => new() { Succeeded = false, Errors = errors.ToList() };
	}
}
