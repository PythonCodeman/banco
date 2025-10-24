using System;
using System.Collections.Generic;

namespace banco.Models;

public partial class Movimiento
{
    public int Id { get; set; }

    public string NumeroCuenta { get; set; } = null!;

    public DateTime? Fecha { get; set; }

    public string? TipoMovimiento { get; set; }

    public decimal Valor { get; set; }

    public decimal Saldo { get; set; }

    public bool? Estado { get; set; }

    public virtual Cuenta NumeroCuentaNavigation { get; set; } = null!;
}
