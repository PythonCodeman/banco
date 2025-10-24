using System;
using System.Collections.Generic;

namespace banco.Models;

public partial class Cliente
{
    public int Clienteid { get; set; }

    public int IdPersona { get; set; }

    public string Password { get; set; } = null!;

    public bool? Estado { get; set; }

    public DateTime? FechaCreacion { get; set; }

    public virtual ICollection<Cuenta> Cuenta { get; set; } = new List<Cuenta>();

    public virtual Persona IdPersonaNavigation { get; set; } = null!;
}
