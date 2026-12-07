using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Tale.Application.Common
{
	public enum ResultStatus { Success , Failed , NotFound , Unavailable}
	public class Result<T>
	{
		public ResultStatus Status { get; private set; }
		public bool Succeeded => Status == ResultStatus.Success;
		public T? Data { get; private set; }
		public List<string> Errors { get; private set; } = new();

		public static Result<T> Ok(T data) => new() { Status = ResultStatus.Success, Data = data };
		public static Result<T> Fail(params string[] errors) => new() { Status = ResultStatus.Failed, Errors = errors.ToList() };
		public static Result<T> Fail(IEnumerable<string> errors) => new() { Status = ResultStatus.Failed, Errors = errors.ToList() };
		public static Result<T> NotFound(string error) => new() { Status = ResultStatus.NotFound, Errors = new() { error } };
		public static Result<T> Unavailable(string error) => new() {Status = ResultStatus.Unavailable, Errors = new() { error } };
	}
}
