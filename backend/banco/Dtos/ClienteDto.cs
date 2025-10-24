using System;
using System.ComponentModel.DataAnnotations;

namespace banco.Dtos
{
    public class ClienteDto
    {
        public int ClienteId { get; set; }
        public string? Password { get; set; }
        public string Nombre { get; set; } = null!;
        public string Genero { get; set; } = null!;
        public int Edad { get; set; }
        public string Identificacion { get; set; } = null!;
        public string Direccion { get; set; } = null!;
        public string Telefono { get; set; } = null!;
         
        public bool ClienteEstado { get; set; }
    }
}