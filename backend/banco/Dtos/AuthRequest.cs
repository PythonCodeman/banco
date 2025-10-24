namespace banco.Dtos
{
    public class AuthRequest
    {
        public int Id { get; set; }
        public string Password { get; set; } = string.Empty;
    }
}