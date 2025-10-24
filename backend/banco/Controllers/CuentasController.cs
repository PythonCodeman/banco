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
    public class CuentasController : ControllerBase
    {
        private readonly IRepository<Cuenta, string> _cuentaRepository;
        private readonly IMovimientoRepository _movimientoRepository;
        private readonly IRepository<Cliente, int> _clienteRepository;
        private readonly ILogger<CuentasController> _logger;

        public CuentasController(
            IRepository<Cuenta, string> cuentaRepository,
            IMovimientoRepository movimientoRepository,
            IRepository<Cliente, int> clienteRepository,
            ILogger<CuentasController> logger)
        {
            _cuentaRepository = cuentaRepository;
            _movimientoRepository = movimientoRepository;
            _clienteRepository = clienteRepository;
            _logger = logger;
        }

        // GET: api/Cuentas
        [HttpGet]
        public async Task<ActionResult<IEnumerable<CuentaDto>>> GetCuentas([FromQuery] int? clienteId)
        {
            var cuentas = (await _cuentaRepository.GetAll())
                .Where(c => c.Estado == true);

            if (clienteId.HasValue)
            {
                cuentas = cuentas.Where(c => c.ClienteId == clienteId.Value);
            }

            var cuentaDtos = cuentas.Select(cuenta => new CuentaDto
            {
                NumeroCuenta = cuenta.NumeroCuenta,
                ClienteId = cuenta.ClienteId,
                TipoCuenta = cuenta.TipoCuenta ?? "",
                SaldoInicial = cuenta.SaldoInicial ?? 0m,
                SaldoActual = cuenta.SaldoActual ?? 0m,
                Estado = cuenta.Estado ?? true
            }).ToList();

            return Ok(new ServiceResponse<List<CuentaDto>>
            {
                Success = true,
                Message = "Cuentas obtenidas correctamente.",
                Data = cuentaDtos
            });
        }


        [HttpGet("{id}")]
        public async Task<ActionResult<CuentaDto>> GetCuenta(string id)
        {
            var cuenta = await _cuentaRepository.GetById(id);

            if (cuenta == null)
            {
                return Ok(new ServiceResponse<CuentaDto>
                {
                    Success = false,
                    Message = "Cuenta no encontrada.",
                    Data = null
                });
            }

            var cuentaDto = new CuentaDto
            {
                NumeroCuenta = cuenta.NumeroCuenta,
                ClienteId = cuenta.ClienteId,
                TipoCuenta = cuenta.TipoCuenta ?? "",
                SaldoInicial = cuenta.SaldoInicial ?? 0m,
                SaldoActual = cuenta.SaldoActual ?? 0m,
                Estado = cuenta.Estado ?? true
            };

            return Ok(new ServiceResponse<CuentaDto>
            {
                Success = true,
                Message = "Cuenta obtenida correctamente.",
                Data = cuentaDto
            });
        }

       
        [HttpPut("{numeroCuenta}")]
        public async Task<IActionResult> PutCuenta(string numeroCuenta, CuentaDto cuentaDto)
        {
            Console.WriteLine("EDITING CUENTA");
            // Validar tipo de cuenta permitido
            var allowedTypes = new[] { "ahorros", "corriente" };
            var tipoLower = (cuentaDto.TipoCuenta ?? string.Empty).Trim().ToLower();
            if (!allowedTypes.Contains(tipoLower) || string.IsNullOrEmpty(tipoLower))
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = $"TipoCuenta inválido. Valores permitidos: {string.Join(", ", allowedTypes)}",
                    Data = null
                });
            }

            // Debe existir una cuenta con ese número para poder editar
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

            if (cuenta.NumeroCuenta != cuentaDto.NumeroCuenta)
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "El número de cuenta no puede ser modificado.",
                    Data = null
                });
            }

            // Solo permitir modificar TipoCuenta y SaldoInicial
            var saldoInicialAnterior = cuenta.SaldoInicial ?? 0m;
            cuenta.TipoCuenta = tipoLower;
            cuenta.SaldoInicial = cuentaDto.SaldoInicial;

            _cuentaRepository.Update(cuenta);
            await _cuentaRepository.SaveChanges();

            // Si cambió el SaldoInicial, recalcular saldos de movimientos y actualizar SaldoActual
            var nuevoSaldoInicial = cuenta.SaldoInicial ?? 0m;
            if (nuevoSaldoInicial != saldoInicialAnterior)
            {
                var movimientos = (await _movimientoRepository.FindAsync(
                    m => m.NumeroCuenta == cuenta.NumeroCuenta && m.Estado == true
                )).OrderBy(m => m.Fecha).ToList();

                decimal saldo = nuevoSaldoInicial;
                foreach (var mov in movimientos)
                {
                    saldo += mov.Valor; // Valor ya firmado
                    mov.Saldo = saldo;
                    _movimientoRepository.Update(mov);
                }
                await _movimientoRepository.SaveChanges();

                cuenta.SaldoActual = saldo;
                _cuentaRepository.Update(cuenta);
                await _cuentaRepository.SaveChanges();
            }

            var updatedCuentaDto = new CuentaDto
            {
                NumeroCuenta = cuenta.NumeroCuenta,
                ClienteId = cuenta.ClienteId,
                TipoCuenta = cuenta.TipoCuenta ?? string.Empty,
                SaldoInicial = cuenta.SaldoInicial ?? 0m,
                SaldoActual = cuenta.SaldoActual ?? 0m,
                Estado = cuenta.Estado ?? true
            };

            return Ok(new ServiceResponse<CuentaDto>
            {
                Success = true,
                Message = "Cuenta actualizada correctamente.",
                Data = updatedCuentaDto
            });
        }

        [HttpPost]
        public async Task<ActionResult<CuentaDto>> PostCuenta(CuentaDto cuentaDto)
        {
            Console.WriteLine("CREATING CUENTA");
            // Validar que TipoCuenta sea "ahorros" o "corriente"
            var allowedTypes = new[] { "ahorros", "corriente" };
            var tipoLower = (cuentaDto.TipoCuenta ?? string.Empty).Trim().ToLower();
            if (!allowedTypes.Contains(tipoLower) || string.IsNullOrEmpty(tipoLower))
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = $"TipoCuenta inválido. Valores permitidos: {string.Join(", ", allowedTypes)}",
                    Data = null
                });
            }

            // Validar que SaldoInicial sea >= 0
            if (cuentaDto.SaldoInicial < 0)
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "El saldo inicial debe ser positivo o cero.",
                    Data = null
                });
            }

            // Validar que el cliente exista
            var cliente = await _clienteRepository.GetById(cuentaDto.ClienteId);
            if (cliente == null)
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "El cliente no existe.",
                    Data = null
                });
            }

            // Validar que numeroCuenta tenga valor y sea parseable como int positivo
            if (string.IsNullOrWhiteSpace(cuentaDto.NumeroCuenta))
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "El número de cuenta es requerido.",
                    Data = null
                });
            }

            if (!int.TryParse(cuentaDto.NumeroCuenta, out int numeroCuentaInt) || numeroCuentaInt <= 0)
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "El número de cuenta debe ser un número entero positivo.",
                    Data = null
                });
            }

            // Verificar que la cuenta no exista ya
            if (await CuentaExists(cuentaDto.NumeroCuenta))
            {
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "La cuenta ya existe.",
                    Data = null
                });
            }

            // Crear la nueva cuenta
            var cuenta = new Cuenta
            {
                NumeroCuenta = cuentaDto.NumeroCuenta,
                ClienteId = cuentaDto.ClienteId,
                TipoCuenta = tipoLower,
                SaldoInicial = cuentaDto.SaldoInicial,
                SaldoActual = cuentaDto.SaldoInicial, // SaldoActual = SaldoInicial
                Estado = true, // Estado siempre true al crear
                FechaCreacion = DateTime.Now
            };

            await _cuentaRepository.Add(cuenta);
            
            try
            {
                await _cuentaRepository.SaveChanges();
            }
            catch (DbUpdateException ex)
            {
                _logger.LogError(ex, "Error al crear la cuenta");
                return Ok(new ServiceResponse<object>
                {
                    Success = false,
                    Message = "Error al crear la cuenta.",
                    Data = null
                });
            }

            var createdCuentaDto = new CuentaDto
            {
                NumeroCuenta = cuenta.NumeroCuenta,
                ClienteId = cuenta.ClienteId,
                TipoCuenta = cuenta.TipoCuenta ?? "",
                SaldoInicial = cuenta.SaldoInicial ?? 0m,
                SaldoActual = cuenta.SaldoActual ?? 0m,
                Estado = cuenta.Estado ?? true
            };

            return Ok(new ServiceResponse<CuentaDto>
            {
                Success = true,
                Message = "Cuenta creada correctamente.",
                Data = createdCuentaDto
            });
        }

        [HttpDelete("{numeroCuenta}")]
        public async Task<IActionResult> DeleteCuenta(string numeroCuenta)
        {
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

            // Soft-delete: mark as inactive
            cuenta.Estado = false;
            _cuentaRepository.Update(cuenta);
            await _cuentaRepository.SaveChanges();

            return Ok(new ServiceResponse<object>
            {
                Success = true,
                Message = "Cuenta eliminada correctamente (borrado lógico).",
                Data = null
            });
        }

        private async Task<bool> CuentaExists(string id)
        {
            return await _cuentaRepository.GetById(id) != null;
        }
    }
}
