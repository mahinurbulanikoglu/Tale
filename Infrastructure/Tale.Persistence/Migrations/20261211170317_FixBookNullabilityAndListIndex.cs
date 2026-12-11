using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Tale.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class FixBookNullabilityAndListIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_BookListItems_Books_BookId1",
                table: "BookListItems");

            migrationBuilder.DropIndex(
                name: "IX_BookLists_Id_Name",
                table: "BookLists");

            migrationBuilder.DropIndex(
                name: "IX_BookLists_UserId",
                table: "BookLists");

            migrationBuilder.DropIndex(
                name: "IX_BookListItems_BookId1",
                table: "BookListItems");

            migrationBuilder.DropColumn(
                name: "BookId1",
                table: "BookListItems");

            migrationBuilder.AlterColumn<string>(
                name: "PublishedDate",
                table: "Books",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20);

            migrationBuilder.AlterColumn<string>(
                name: "Authors",
                table: "Books",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100);

            migrationBuilder.CreateIndex(
                name: "IX_BookLists_UserId_Name",
                table: "BookLists",
                columns: new[] { "UserId", "Name" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_BookLists_UserId_Name",
                table: "BookLists");

            migrationBuilder.AlterColumn<string>(
                name: "PublishedDate",
                table: "Books",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Authors",
                table: "Books",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "character varying(500)",
                oldMaxLength: 500,
                oldNullable: true);

            migrationBuilder.AddColumn<int>(
                name: "BookId1",
                table: "BookListItems",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_BookLists_Id_Name",
                table: "BookLists",
                columns: new[] { "Id", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BookLists_UserId",
                table: "BookLists",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_BookListItems_BookId1",
                table: "BookListItems",
                column: "BookId1");

            migrationBuilder.AddForeignKey(
                name: "FK_BookListItems_Books_BookId1",
                table: "BookListItems",
                column: "BookId1",
                principalTable: "Books",
                principalColumn: "Id");
        }
    }
}
