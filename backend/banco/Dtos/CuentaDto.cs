using System;
using System.ComponentModel.DataAnnotations;

namespace banco.Dtos
{
    public class CuentaDto
    {
        public int CuentaId { get; set; }
        public string NumeroCuenta { get; set; } = null!;
        public int ClienteId { get; set; }
        public string TipoCuenta { get; set; } = null!;
        public decimal SaldoInicial { get; set; }
        public decimal SaldoActual { get; set; }
        public bool Estado { get; set; }
    }
}