using banco.Dtos;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using banco.Data;
using banco.Models;
using banco.Repository;

namespace banco.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class MovimientosController : ControllerBase
    {
        private readonly IMovimientoRepository _movimientoRepository;
        private readonly ICuentaRepository _cuentaRepository;
        private readonly IConfiguration _configuration;

        public MovimientosController(IMovimientoRepository movimientoRepository, ICuentaRepository cuentaRepository, IConfiguration configuration)
        {
            _movimientoRepository = movimientoRepository;
            _cuentaRepository = cuentaRepository;
            _configuration = configuration;
        }

        // GET: api/Movimientos
        [HttpGet]
        public async Task<ActionResult<IEnumerable<MovimientoDto>>> GetMovimientos([FromQuery] string? numeroCuenta)
        {
            var movimientos = (await _movimientoRepository.GetAll())
                .Where(m => m.Estado == true);

            if (!string.IsNullOrEmpty(numeroCuenta))
            {
                movimientos = movimientos.Where(m => m.NumeroCuenta == numeroCuenta);
            }

            var movimientoDtos = movimientos.Select(movimiento => new MovimientoDto
            {
                MovimientoId = movimiento.Id,
                NumeroCuenta = movimiento.NumeroCuenta,
                Fecha = movimiento.Fecha ?? DateTime.Now,
                TipoMovimiento = movimiento.TipoMovimiento ?? "",
                Valor = movimiento.Valor,
                Saldo = movimiento.Saldo,
                Estado = movimiento.Estado ?? true
            }).ToList();

            return Ok(new ServiceResponse<List<MovimientoDto>>
            {
                Success = true,
                Message = "Movimientos obtenidos correctamente.",
                Data = movimientoDtos
            });
        }

        // GET: api/Movimientos/5
        [HttpGet("{id}")]
        public async Task<ActionResult<MovimientoDto>> GetMovimiento(int id)
        {
            var movimiento = await _movimientoRepository.GetById(id);

            if (movimiento == null)
            {
                return Ok(new ServiceResponse<MovimientoDto>
                {
                    Success = false,
                    Message = "Movimiento no encontrado.",
                    Data = null
                });
            }

            var movimientoDto = new MovimientoDto
            {
                MovimientoId = movimiento.Id,
                NumeroCuenta = movimiento.NumeroCuenta,
                Fecha = movimiento.Fecha ?? DateTime.Now,
                TipoMovimiento = movimiento.TipoMovimiento ?? "",
                Valor = movimiento.Valor,
                Saldo = movimiento.Saldo,
                Estado = movimiento.Estado ?? true
            };

            return Ok(new ServiceResponse<MovimientoDto>
            {
                Success = true,
                Message = "Movimiento obtenido correctamente.",
                Data = movimientoDto
            });
        }

        // PUT: api/Movimientos/5
        // To protect from overposting attacks, see https://go.microsoft.com/fwlink/?linkid=2123754
        [HttpPut("{id}")]
        public async Task<IActionResult> PutMovimiento(int id, MovimientoDto modified)
        {
            var limiteDiario = _configuration.GetValue<decimal>("BusinessRules:LimiteDiarioDebito");
            
            // Get the movimiento to update
            var prev = await _movimientoRepository.GetById(id);
            if (prev == null)
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "Movimiento no encontrado.",
                    Data = null
                });
            }

            // Get cuenta to retrieve SaldoInicial
            var cuenta = await _cuentaRepository.GetById(prev.NumeroCuenta);
            if (cuenta == null)
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "Cuenta no encontrada.",
                    Data = null
                });
            }
             
            // Validar saldo suficiente si es débito
            if (modified.TipoMovimiento?.ToLower() == "debito" 
            && (Math.Abs(modified.Valor) - Math.Abs(prev.Valor))> cuenta.SaldoActual
            && (Math.Abs(modified.Valor) > Math.Abs(prev.Valor)))
            {
                Console.WriteLine($"mod: {modified.Valor}, prev: {prev.Valor}");
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "Saldo insuficiente.",
                    Data = null
                });
            }
                // Validar límite diario si es débito
            if (prev.TipoMovimiento?.ToLower() == "debito")
            {
                var hoy = DateTime.Today;
                var movimientosCuenta = await _movimientoRepository.FindAsync(
                    m => m.NumeroCuenta == prev.NumeroCuenta && m.Estado == true
                );

                // Calcular total de débitos del día excluyendo el movimiento actual
                var totalDebitosHoy = movimientosCuenta
                    .Where(m => m.TipoMovimiento == "debito" 
                        && m.Fecha.HasValue 
                        && m.Fecha.Value.Date == hoy
                        && m.Id != id) // Excluir el movimiento actual
                    .Sum(m => Math.Abs(m.Valor));

                if (totalDebitosHoy + Math.Abs(modified.Valor) > limiteDiario)
                {
                    return Ok(new ServiceResponse<object>
                    {
                        Success = false,
                        Message = "Cupo diario excedido.",
                        Data = null
                    });
                }
            }

            // Update the valor
            prev.Valor = modified.Valor;
            _movimientoRepository.Update(prev);
            await _movimientoRepository.SaveChanges();

            // Get all active movimientos for the same cuenta, ordered by Fecha ascending
            var movimientos = (await _movimientoRepository.FindAsync(
                m => m.NumeroCuenta == prev.NumeroCuenta && m.Estado == true
            )).OrderBy(m => m.Fecha).ToList();

            // Recalculate saldos starting from SaldoInicial
            decimal saldo = cuenta.SaldoInicial ?? 0m;
            foreach (var mov in movimientos)
            {
                saldo += mov.Valor; // Valor is already signed (positive for credito, negative for debito)
                mov.Saldo = saldo;
                _movimientoRepository.Update(mov);
            }
            await _movimientoRepository.SaveChanges();

            // Update cuenta's saldoActual
            cuenta.SaldoActual = saldo;
            _cuentaRepository.Update(cuenta);
            await _cuentaRepository.SaveChanges();

            return Ok(new ServiceResponse<object>
            {
                Success = true,
                Message = "Movimiento actualizado correctamente.",
                Data = null
            });
        }

        // POST: api/Movimientos
        // To protect from overposting attacks, see https://go.microsoft.com/fwlink/?linkid=2123754



[HttpPost]
public async Task<ActionResult<MovimientoDto>> PostMovimiento(MovimientoDto movimientoDto)
{
    Console.WriteLine("========== INICIO PostMovimiento ==========");
    Console.WriteLine($"NumeroCuenta: {movimientoDto.NumeroCuenta}, TipoMovimiento: {movimientoDto.TipoMovimiento}, Valor: {movimientoDto.Valor}");
    
    var limiteDiario = _configuration.GetValue<decimal>("BusinessRules:LimiteDiarioDebito");

    var cuenta = await _cuentaRepository.GetById(movimientoDto.NumeroCuenta);
    if (cuenta == null)
    {
        Console.WriteLine("ERROR: La cuenta no existe");
        return Ok(new ServiceResponse<object>
        {
            Success = false,
            Message = "La cuenta no existe.",
            Data = null
        });
    }
    Console.WriteLine($"Cuenta encontrada - SaldoActual: {cuenta.SaldoActual}");

    var hoy = DateTime.Today;

    // movimientos de la cuenta
    var movimientosCuenta = await _movimientoRepository.FindAsync(
        m => m.NumeroCuenta == movimientoDto.NumeroCuenta && m.Estado == true
    );

    var totalDebitosHoy = movimientosCuenta
        .Where(m => m.TipoMovimiento == "debito"  && m.Fecha.HasValue && m.Fecha.Value.Date == hoy)
        .Sum(m => Math.Abs(m.Valor));

    if (movimientoDto.TipoMovimiento.ToLower() == "debito")
    {
        Console.WriteLine($"Procesando DEBITO - Valor: {movimientoDto.Valor}, SaldoActual: {cuenta.SaldoActual}, TotalDebitosHoy: {totalDebitosHoy}");
        
        if (cuenta.SaldoActual < Math.Abs(movimientoDto.Valor))
        {
            Console.WriteLine("ERROR: Saldo no disponible");
            return Ok(new ServiceResponse<object>
            {
                Success = false,
                Message = "Saldo no disponible.",
                Data = null
            });
        }

        if (totalDebitosHoy + Math.Abs(movimientoDto.Valor) > limiteDiario)
        {
            Console.WriteLine("ERROR: Cupo diario excedido");
            return Ok(new ServiceResponse<object>
            {
                Success = false,
                Message = "Cupo diario excedido.",
                Data = null
            });
        }

        cuenta.SaldoActual -= Math.Abs(movimientoDto.Valor);
        Console.WriteLine($"Después de débito - SaldoActual: {cuenta.SaldoActual}");
    }
    else if (movimientoDto.TipoMovimiento.ToLower() == "credito")
    {
        Console.WriteLine($"Procesando CREDITO - Valor: {movimientoDto.Valor}, SaldoActual antes: {cuenta.SaldoActual}");
        cuenta.SaldoActual += Math.Abs(movimientoDto.Valor);
        Console.WriteLine($"Después de crédito - SaldoActual: {cuenta.SaldoActual}");
    }
    else
    {
        Console.WriteLine($"ERROR: Tipo de movimiento inválido: {movimientoDto.TipoMovimiento}");
        return Ok(new ServiceResponse<object>
        {
            Success = false,
            Message = "Tipo de movimiento inválido.",
            Data = null
        });
    }

    // Maintain running total (SaldoActual)
    var movimiento = new Movimiento
    {
        NumeroCuenta = cuenta.NumeroCuenta,
        Valor =  (movimientoDto.TipoMovimiento.ToLower() == "credito")? Math.Abs(movimientoDto.Valor) : - Math.Abs(movimientoDto.Valor),
        TipoMovimiento = movimientoDto.TipoMovimiento,
        Saldo = cuenta.SaldoActual ?? 0m,
        Fecha = DateTime.Now,
        Estado = movimientoDto.Estado
    };
    Console.WriteLine($">>>>>>>>>>>>>>>Nuevo valor del movimiento {movimiento.Valor}: Saldo:{cuenta.SaldoActual}");

    await _movimientoRepository.Add(movimiento);
    await _movimientoRepository.SaveChanges();

    return Ok(new ServiceResponse<MovimientoDto>
    {
        Success = true,
        Message = "Movimiento creado correctamente.",
        Data = new MovimientoDto
        {
            MovimientoId = movimiento.Id,
            NumeroCuenta = movimiento.NumeroCuenta,
            Fecha = movimiento.Fecha ?? DateTime.Now,
            TipoMovimiento = movimiento.TipoMovimiento ?? "",
            Valor = movimiento.Valor,
            Saldo = movimiento.Saldo,
            Estado = movimiento.Estado ?? true
        }
    });
}


        // DELETE: api/Movimientos/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteMovimiento(int id)
        {
            var deleteme = await _movimientoRepository.GetById(id);
            if (deleteme == null)
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "Movimiento no encontrado.",
                    Data = null
                });
            }

            string numeroCuenta = deleteme.NumeroCuenta;

            // Soft-delete
            deleteme.Estado = false;
            _movimientoRepository.Update(deleteme);
            await _movimientoRepository.SaveChanges();

            // Get cuenta to retrieve SaldoInicial
            var cuenta = await _cuentaRepository.GetById(numeroCuenta);
            if (cuenta == null)
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "Cuenta no encontrada.",
                    Data = null
                });
            }

            // Get all active movimientos for the same cuenta, ordered by Fecha ascending
            var movimientos = (await _movimientoRepository.FindAsync(
                m => m.NumeroCuenta == numeroCuenta && m.Estado == true
            )).OrderBy(m => m.Fecha).ToList();

            // Recalculate saldos starting from SaldoInicial
            decimal saldo = cuenta.SaldoInicial ?? 0m;
            foreach (var mov in movimientos)
            {
                saldo += mov.Valor; // Valor is already signed (positive for credito, negative for debito)
                mov.Saldo = saldo;
                _movimientoRepository.Update(mov);
            }
            await _movimientoRepository.SaveChanges();

            // Update cuenta's saldoActual
            cuenta.SaldoActual = saldo;
            _cuentaRepository.Update(cuenta);
            await _cuentaRepository.SaveChanges();

            return Ok(new ServiceResponse<object>
            {
                Success = true,
                Message = "Movimiento eliminado correctamente.",
                Data = null
            });
        }

        private async Task<bool> MovimientoExists(int id)
        {
            return await _movimientoRepository.GetById(id) != null;
        }
    }
}