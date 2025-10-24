using System;
using System.Collections.Generic;

namespace banco.Models;

public partial class Cuenta
{
    public string NumeroCuenta { get; set; } = null!;

    public int ClienteId { get; set; }

    public string? TipoCuenta { get; set; }

    public decimal? SaldoInicial { get; set; }

    public decimal? SaldoActual { get; set; }

    public bool? Estado { get; set; }

    public DateTime? FechaCreacion { get; set; }

    public virtual Cliente Cliente { get; set; } = null!;

    public virtual ICollection<Movimiento> Movimientos { get; set; } = new List<Movimiento>();
}
