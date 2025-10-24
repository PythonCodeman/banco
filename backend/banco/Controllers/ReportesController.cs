using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using banco.Models;
using banco.Repository;
using QuestPDF.Fluent;
using QuestPDF.Helpers;

namespace banco.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ReportesController : ControllerBase
    {
        private readonly IRepository<Cliente, int> _clienteRepository;
        private readonly IRepository<Cuenta, string> _cuentaRepository;
        private readonly IRepository<Movimiento, int> _movimientoRepository;
        private readonly IRepository<Persona, int> _personaRepository;

        public ReportesController(
            IRepository<Cliente, int> clienteRepository,
            IRepository<Cuenta, string> cuentaRepository,
            IRepository<Movimiento, int> movimientoRepository,
            IRepository<Persona, int> personaRepository)
        {
            _clienteRepository = clienteRepository;
            _cuentaRepository = cuentaRepository;
            _movimientoRepository = movimientoRepository;
            _personaRepository = personaRepository;
        }

        [HttpGet]
        public async Task<ActionResult<banco.Dtos.ServiceResponse<object>>> GetEstadoCuenta(
            [FromQuery] int clienteId,
            [FromQuery] DateTime fechaDesde,
            [FromQuery] DateTime fechaHasta)
        {
            var cliente = await _clienteRepository.GetById(clienteId);
            if (cliente == null)
            {
                return Ok(new banco.Dtos.ServiceResponse<object>
                {
                    Success = false,
                    Message = "Cliente no encontrado.",
                    Data = null,
                    StatusCode = 404
                });
            }

            var persona = await _personaRepository.GetById(cliente.IdPersona);
            if (persona == null)
            {
                return Ok(new banco.Dtos.ServiceResponse<object>
                {
                    Success = false,
                    Message = "Persona no encontrada para el cliente.",
                    Data = null,
                    StatusCode = 404
                });
            }

            var cuentas = (await _cuentaRepository.GetAll())
                .Where(c => c.ClienteId == cliente.Clienteid && c.Estado==true)
                .ToList();

            var reporteCuentas = new List<object>();
            var fechaHastaFin = fechaHasta.Date.AddDays(1).AddTicks(-1); // Include entire end date

            foreach (var cuenta in cuentas)
            {
                var movimientos = (await _movimientoRepository.GetAll())
                    .Where(m => m.NumeroCuenta == cuenta.NumeroCuenta 
                        && m.Fecha >= fechaDesde.Date 
                        && m.Fecha <= fechaHastaFin 
                        && m.Estado == true)
                    .OrderBy(m => m.Fecha)
                    .ToList();

                var totalCreditos = movimientos.Where(m => m.TipoMovimiento == "credito").Sum(m => m.Valor);
                var totalDebitos = movimientos.Where(m => m.TipoMovimiento == "debito").Sum(m => m.Valor);

                reporteCuentas.Add(new
                {
                    cuenta.NumeroCuenta,
                    cuenta.TipoCuenta,
                    cuenta.SaldoInicial,
                    cuenta.Estado,
                    cuenta.SaldoActual,
                    Movimientos = movimientos.Select(m => new
                    {
                        m.Fecha,
                        m.TipoMovimiento,
                        m.Valor,
                        m.Saldo
                    }),
                    TotalCreditos = totalCreditos,
                    TotalDebitos = totalDebitos
                });
            }

            return Ok(new banco.Dtos.ServiceResponse<object>
            {
                Success = true,
                Message = "Reporte generado correctamente.",
                StatusCode = 200,
                Data = new
                {
                    Cliente = new
                    {
                        persona.Nombre,
                        persona.Identificacion
                    },
                    Reporte = reporteCuentas
                }
            });
        }

        // [HttpGet("pdf")]
        // public async Task<IActionResult> GetEstadoCuentaPdf(
        //     [FromQuery] int clienteId,
        //     [FromQuery] DateTime fechaInicio,
        //     [FromQuery] DateTime fechaFin)
        // {
        //     var cliente = await _clienteRepository.GetById(clienteId);
        //     if (cliente == null)
        //     {
        //         return NotFound("Cliente no encontrado.");
        //     }

        //     var cuentas = (await _cuentaRepository.GetAll())
        //         .Where(c => c.ClienteId == cliente.Clienteid)
        //         .ToList();

        //     var reporteCuentas = new List<object>();

        //     foreach (var cuenta in cuentas)
        //     {
        //         var movimientos = (await _movimientoRepository.GetAll())
        //             .Where(m => m.NumeroCuenta == cuenta.NumeroCuenta && m.Fecha >= fechaInicio && m.Fecha <= fechaFin)
        //             .OrderBy(m => m.Fecha)
        //             .ToList();

        //         var totalCreditos = movimientos.Where(m => m.TipoMovimiento == "credito").Sum(m => m.Valor);
        //         var totalDebitos = movimientos.Where(m => m.TipoMovimiento == "debito").Sum(m => m.Valor);

        //         reporteCuentas.Add(new
        //         {
        //             cuenta.NumeroCuenta,
        //             cuenta.TipoCuenta,
        //             cuenta.SaldoInicial,
        //             cuenta.Estado,
        //             cuenta.SaldoActual,
        //             Movimientos = movimientos.Select(m => new
        //             {
        //                 m.Fecha,
        //                 m.TipoMovimiento,
        //                 m.Valor,
        //                 m.Saldo
        //             }),
        //             TotalCreditos = totalCreditos,
        //             TotalDebitos = totalDebitos
        //         });
        //     }

        //     var document = Document.Create(container =>
        //     {
        //         container.Page(page =>
        //         {
        //             page.Size(PageSizes.A4);
        //             page.Margin(2, QuestPDF.Helpers.Unit.Centimetre);
        //             page.PageColor(Colors.White);
        //             page.DefaultTextStyle(x => x.FontSize(12));

        //             page.Header()
        //                 .Text("Estado de Cuenta")
        //                 .SemiBold().FontSize(24).AlignCenter();

        //             page.Content()
        //                 .PaddingVertical(1, QuestPDF.Helpers.Unit.Centimetre)
        //                 .Column(x =>
        //                 {
        //                     x.Spacing(20);

        //                     x.Item().Text($"Cliente: {cliente.IdPersonaNavigation.Nombre} ({cliente.IdPersonaNavigation.Identificacion})");
        //                     x.Item().Text($"Periodo: {fechaInicio.ToShortDateString()} - {fechaFin.ToShortDateString()}");

        //                                                         foreach (dynamic cuentaReporte in reporteCuentas)
        //                                                         {
        //                                                             x.Item().Text($"Cuenta: {cuentaReporte.NumeroCuenta} - {cuentaReporte.TipoCuenta}").SemiBold();
        //                                                             x.Item().Text($"Saldo Actual: {cuentaReporte.SaldoActual:C}");
        //                                                             x.Item().Text($"Total Créditos: {cuentaReporte.TotalCreditos:C}");
        //                                                             x.Item().Text($"Total Débitos: {cuentaReporte.TotalDebitos:C}");
        //                            
        //                                                             x.Item().Table(table =>
        //                                                             {
        //                                                                 table.Columns(columns =>
        //                                                                 {
        //                                                                     columns.AddColumn().RelativeColumn();
        //                                                                     columns.AddColumn().RelativeColumn();
        //                                                                     columns.AddColumn().RelativeColumn();
        //                                                                     columns.AddColumn().RelativeColumn();
        //                                                                 });
        //                            
        //                                                                 table.Header(header =>
        //                                                                 {
        //                                                                     header.Cell().Text("Fecha");
        //                                                                     header.Cell().Text("Tipo");
        //                                                                     header.Cell().Text("Valor");
        //                                                                     header.Cell().Text("Saldo");
        //                                                                 });
        //                            
        //                                                                 foreach (dynamic movimientoReporte in cuentaReporte.Movimientos)
        //                                                                 {
        //                                                                     table.Cell().Text((string)movimientoReporte.Fecha.ToShortDateString());
        //                                                                     table.Cell().Text((string)movimientoReporte.TipoMovimiento);
        //                                                                     table.Cell().Text((string)$"{movimientoReporte.Valor:C}");
        //                                                                     table.Cell().Text((string)$"{movimientoReporte.Saldo:C}");
        //                                                                 }
        //                                                             });
        //                                                         }
        //                        });
        //                });
        //            });

        //     byte[] pdfBytes = document.GeneratePdf();
        //     string base64Pdf = Convert.ToBase64String(pdfBytes);

        //     return Ok(base64Pdf);
        // }
    }
}
