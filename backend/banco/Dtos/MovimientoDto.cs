using System;
using System.ComponentModel.DataAnnotations;

namespace banco.Dtos
{
    public class MovimientoDto
    {
        public int MovimientoId { get; set; }
        public string NumeroCuenta { get; set; } = null!;
        public DateTime Fecha { get; set; }
        public string TipoMovimiento { get; set; } = null!;
        public decimal Valor { get; set; }
        public decimal Saldo { get; set; }
        public bool Estado { get; set; }
    }
}