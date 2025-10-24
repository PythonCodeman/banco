using System;
using System.Collections.Generic;

namespace banco.Models;

public partial class Persona
{
    public int Id { get; set; }

    public string Nombre { get; set; } = null!;

    public char? Genero { get; set; }

    public int? Edad { get; set; }

    public string Identificacion { get; set; } = null!;

    public string? Direccion { get; set; }

    public string? Telefono { get; set; }

    public bool? Estado { get; set; }

    public DateTime? FechaCreacion { get; set; }

    public virtual Cliente? Cliente { get; set; }
}
