using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Tale.Application.DTOs.Auth
{
	public class RegisterRequest
	{
		[Required , MinLength(3) , MaxLength(50)]
		public string UserName { get; set; } = string.Empty;
		[Required , EmailAddress]
		public string Email { get; set; } = string.Empty;
		[Required]
		public string Password { get; set; } = string.Empty;
	}
}
