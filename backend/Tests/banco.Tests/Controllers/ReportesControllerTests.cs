using Xunit;
using Moq;
using FluentAssertions;
using banco.Controllers;
using banco.Models;
using banco.Repository;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Dynamic;
using System.Linq;
using System.Threading.Tasks;

namespace banco.Tests.Controllers
{
    /// <summary>
    /// Unit tests for ReportesController endpoints
    /// Tests validate report generation, date filtering, and data aggregation
    /// </summary>
    public class ReportesControllerTests
    {
        private readonly Mock<IRepository<Cliente, int>> _mockClienteRepo;
        private readonly Mock<IRepository<Cuenta, string>> _mockCuentaRepo;
        private readonly Mock<IRepository<Movimiento, int>> _mockMovimientoRepo;
        private readonly ReportesController _controller;

        public ReportesControllerTests()
        {
            _mockClienteRepo = new Mock<IRepository<Cliente, int>>();
            _mockCuentaRepo = new Mock<IRepository<Cuenta, string>>();
            _mockMovimientoRepo = new Mock<IRepository<Movimiento, int>>();
            _controller = new ReportesController(
                _mockClienteRepo.Object,
                _mockCuentaRepo.Object,
                _mockMovimientoRepo.Object
            );
        }

        #region GetEstadoCuenta Tests

        [Fact]
        public async Task GetEstadoCuenta_ReturnsReport_WithAllMovimientosInDateRange()
        {
            // Arrange - Test report generation with date filtering
            var persona = new Persona 
            { 
                Id = 1, 
                Nombre = "Juan Pérez", 
                Identificacion = "001" 
            };

            var cliente = new Cliente 
            { 
                Clienteid = 1, 
                IdPersona = 1, 
                IdPersonaNavigation = persona,
                Estado = true 
            };

            var cuentas = new List<Cuenta>
            {
                new Cuenta 
                { 
                    NumeroCuenta = "001", 
                    ClienteId = 1, 
                    TipoCuenta = "ahorros", 
                    SaldoInicial = 1000m, 
                    SaldoActual = 1300m, 
                    Estado = true 
                }
            };

            var fechaInicio = new DateTime(2025, 10, 1);
            var fechaFin = new DateTime(2025, 10, 31);

            var movimientos = new List<Movimiento>
            {
                new Movimiento 
                { 
                    Id = 1, 
                    NumeroCuenta = "001", 
                    TipoMovimiento = "credito", 
                    Valor = 500m, 
                    Saldo = 1500m, 
                    Fecha = new DateTime(2025, 10, 15) 
                },
                new Movimiento 
                { 
                    Id = 2, 
                    NumeroCuenta = "001", 
                    TipoMovimiento = "debito", 
                    Valor = -200m, 
                    Saldo = 1300m, 
                    Fecha = new DateTime(2025, 10, 20) 
                },
                new Movimiento 
                { 
                    Id = 3, 
                    NumeroCuenta = "001", 
                    TipoMovimiento = "credito", 
                    Valor = 100m, 
                    Saldo = 1400m, 
                    Fecha = new DateTime(2025, 11, 5) // Outside range
                }
            };

            _mockClienteRepo.Setup(r => r.GetById(1)).ReturnsAsync(cliente);
            _mockCuentaRepo.Setup(r => r.GetAll()).ReturnsAsync(cuentas);
            _mockMovimientoRepo.Setup(r => r.GetAll()).ReturnsAsync(movimientos);

            // Act
            var result = await _controller.GetEstadoCuenta(1, fechaInicio, fechaFin);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var envelope = okResult.Value!;
            var dataProp = envelope.GetType().GetProperty("Data");
            var response = dataProp!.GetValue(envelope);
            response.Should().NotBeNull();
            
            // Verify structure contains Cliente and Reporte
            var responseType = response!.GetType();
            var clienteProperty = responseType.GetProperty("Cliente");
            var reporteProperty = responseType.GetProperty("Reporte");
            
            clienteProperty.Should().NotBeNull();
            reporteProperty.Should().NotBeNull();
            
            var reporteCuentas = reporteProperty!.GetValue(response) as IEnumerable<object>;
            reporteCuentas.Should().NotBeNull();
            reporteCuentas.Should().HaveCount(1);
        }

        [Fact]
        public async Task GetEstadoCuenta_CalculatesTotalCreditosAndDebitos_Correctly()
        {
            // Arrange - Test aggregation of credits and debits
            var persona = new Persona 
            { 
                Id = 1, 
                Nombre = "María García", 
                Identificacion = "002" 
            };

            var cliente = new Cliente 
            { 
                Clienteid = 1, 
                IdPersona = 1, 
                IdPersonaNavigation = persona,
                Estado = true 
            };

            var cuentas = new List<Cuenta>
            {
                new Cuenta 
                { 
                    NumeroCuenta = "001", 
                    ClienteId = 1, 
                    TipoCuenta = "corriente", 
                    SaldoInicial = 2000m, 
                    SaldoActual = 2500m, 
                    Estado = true 
                }
            };

            var fechaInicio = new DateTime(2025, 10, 1);
            var fechaFin = new DateTime(2025, 10, 31);

            var movimientos = new List<Movimiento>
            {
                new Movimiento 
                { 
                    Id = 1, 
                    NumeroCuenta = "001", 
                    TipoMovimiento = "credito", 
                    Valor = 1000m, 
                    Saldo = 3000m, 
                    Fecha = new DateTime(2025, 10, 10) 
                },
                new Movimiento 
                { 
                    Id = 2, 
                    NumeroCuenta = "001", 
                    TipoMovimiento = "credito", 
                    Valor = 500m, 
                    Saldo = 3500m, 
                    Fecha = new DateTime(2025, 10, 15) 
                },
                new Movimiento 
                { 
                    Id = 3, 
                    NumeroCuenta = "001", 
                    TipoMovimiento = "debito", 
                    Valor = -300m, 
                    Saldo = 3200m, 
                    Fecha = new DateTime(2025, 10, 20) 
                },
                new Movimiento 
                { 
                    Id = 4, 
                    NumeroCuenta = "001", 
                    TipoMovimiento = "debito", 
                    Valor = -700m, 
                    Saldo = 2500m, 
                    Fecha = new DateTime(2025, 10, 25) 
                }
            };

            _mockClienteRepo.Setup(r => r.GetById(1)).ReturnsAsync(cliente);
            _mockCuentaRepo.Setup(r => r.GetAll()).ReturnsAsync(cuentas);
            _mockMovimientoRepo.Setup(r => r.GetAll()).ReturnsAsync(movimientos);

            // Act
            var result = await _controller.GetEstadoCuenta(1, fechaInicio, fechaFin);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var envelope = okResult.Value!;
            var dataProp = envelope.GetType().GetProperty("Data");
            var response = dataProp!.GetValue(envelope);
            var reporteProperty = response!.GetType().GetProperty("Reporte");
            var reporteCuentas = reporteProperty!.GetValue(response) as IEnumerable<object>;
            var cuenta = reporteCuentas!.First();
            
            var totalCreditosProperty = cuenta.GetType().GetProperty("TotalCreditos");
            var totalDebitosProperty = cuenta.GetType().GetProperty("TotalDebitos");
            
            var totalCreditos = (decimal)totalCreditosProperty!.GetValue(cuenta)!;
            var totalDebitos = (decimal)totalDebitosProperty!.GetValue(cuenta)!;
            
            totalCreditos.Should().Be(1500m); // 1000 + 500
            totalDebitos.Should().Be(-1000m); // -300 + -700
        }

        [Fact]
        public async Task GetEstadoCuenta_ReturnsNotFound_WhenClienteDoesNotExist()
        {
            // Arrange
            _mockClienteRepo.Setup(r => r.GetById(999)).ReturnsAsync((Cliente?)null);

            var fechaInicio = new DateTime(2025, 10, 1);
            var fechaFin = new DateTime(2025, 10, 31);

            // Act
            var result = await _controller.GetEstadoCuenta(999, fechaInicio, fechaFin);

            // Assert
            result.Result.Should().BeOfType<NotFoundObjectResult>();
            var okNotFound = result.Result as OkObjectResult;
            var envelope = okNotFound!.Value!;
            var successProp = envelope.GetType().GetProperty("Success");
            var statusCodeProp = envelope.GetType().GetProperty("StatusCode");
            var messageProp = envelope.GetType().GetProperty("Message");
            ((bool)successProp!.GetValue(envelope)!).Should().BeFalse();
            ((int)statusCodeProp!.GetValue(envelope)!).Should().Be(404);
            ((string)messageProp!.GetValue(envelope)!).Should().Be("Cliente no encontrado.");
        }

        [Fact]
        public async Task GetEstadoCuenta_ReturnsEmptyReport_WhenNoMovimientosInDateRange()
        {
            // Arrange - Test edge case: date range with no transactions
            var persona = new Persona 
            { 
                Id = 1, 
                Nombre = "Pedro López", 
                Identificacion = "003" 
            };

            var cliente = new Cliente 
            { 
                Clienteid = 1, 
                IdPersona = 1, 
                IdPersonaNavigation = persona,
                Estado = true 
            };

            var cuentas = new List<Cuenta>
            {
                new Cuenta 
                { 
                    NumeroCuenta = "001", 
                    ClienteId = 1, 
                    TipoCuenta = "ahorros", 
                    SaldoInicial = 1000m, 
                    SaldoActual = 1000m, 
                    Estado = true 
                }
            };

            var fechaInicio = new DateTime(2025, 12, 1);
            var fechaFin = new DateTime(2025, 12, 31);

            var movimientos = new List<Movimiento>
            {
                new Movimiento 
                { 
                    Id = 1, 
                    NumeroCuenta = "001", 
                    TipoMovimiento = "credito", 
                    Valor = 500m, 
                    Saldo = 1500m, 
                    Fecha = new DateTime(2025, 10, 15) // Outside range
                }
            };

            _mockClienteRepo.Setup(r => r.GetById(1)).ReturnsAsync(cliente);
            _mockCuentaRepo.Setup(r => r.GetAll()).ReturnsAsync(cuentas);
            _mockMovimientoRepo.Setup(r => r.GetAll()).ReturnsAsync(movimientos);

            // Act
            var result = await _controller.GetEstadoCuenta(1, fechaInicio, fechaFin);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var envelope = okResult.Value!;
            var dataProp = envelope.GetType().GetProperty("Data");
            var response = dataProp!.GetValue(envelope);
            var reporteProperty = response!.GetType().GetProperty("Reporte");
            var reporteCuentas = reporteProperty!.GetValue(response) as IEnumerable<object>;
            var cuenta = reporteCuentas!.First();
            
            var movimientosProperty = cuenta.GetType().GetProperty("Movimientos");
            var movimientosList = movimientosProperty!.GetValue(cuenta) as IEnumerable<object>;
            
            movimientosList.Should().BeEmpty(); // No movimientos in range
            
            var totalCreditosProperty = cuenta.GetType().GetProperty("TotalCreditos");
            var totalCreditos = (decimal)totalCreditosProperty!.GetValue(cuenta)!;
            totalCreditos.Should().Be(0m);
        }

        [Fact]
        public async Task GetEstadoCuenta_IncludesMultipleCuentas_ForSameCliente()
        {
            // Arrange - Test client with multiple accounts
            var persona = new Persona 
            { 
                Id = 1, 
                Nombre = "Ana Martínez", 
                Identificacion = "004" 
            };

            var cliente = new Cliente 
            { 
                Clienteid = 1, 
                IdPersona = 1, 
                IdPersonaNavigation = persona,
                Estado = true 
            };

            var cuentas = new List<Cuenta>
            {
                new Cuenta 
                { 
                    NumeroCuenta = "001", 
                    ClienteId = 1, 
                    TipoCuenta = "ahorros", 
                    SaldoInicial = 1000m, 
                    SaldoActual = 1200m, 
                    Estado = true 
                },
                new Cuenta 
                { 
                    NumeroCuenta = "002", 
                    ClienteId = 1, 
                    TipoCuenta = "corriente", 
                    SaldoInicial = 2000m, 
                    SaldoActual = 2500m, 
                    Estado = true 
                }
            };

            var fechaInicio = new DateTime(2025, 10, 1);
            var fechaFin = new DateTime(2025, 10, 31);

            var movimientos = new List<Movimiento>
            {
                new Movimiento 
                { 
                    Id = 1, 
                    NumeroCuenta = "001", 
                    TipoMovimiento = "credito", 
                    Valor = 200m, 
                    Saldo = 1200m, 
                    Fecha = new DateTime(2025, 10, 10) 
                },
                new Movimiento 
                { 
                    Id = 2, 
                    NumeroCuenta = "002", 
                    TipoMovimiento = "credito", 
                    Valor = 500m, 
                    Saldo = 2500m, 
                    Fecha = new DateTime(2025, 10, 15) 
                }
            };

            _mockClienteRepo.Setup(r => r.GetById(1)).ReturnsAsync(cliente);
            _mockCuentaRepo.Setup(r => r.GetAll()).ReturnsAsync(cuentas);
            _mockMovimientoRepo.Setup(r => r.GetAll()).ReturnsAsync(movimientos);

            // Act
            var result = await _controller.GetEstadoCuenta(1, fechaInicio, fechaFin);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var envelope = okResult.Value!;
            var dataProp = envelope.GetType().GetProperty("Data");
            var response = dataProp!.GetValue(envelope);
            var reporteProperty = response!.GetType().GetProperty("Reporte");
            var reporteCuentas = reporteProperty!.GetValue(response) as IEnumerable<object>;
            
            reporteCuentas.Should().HaveCount(2); // Both accounts included
            
            var cuentasList = reporteCuentas!.ToList();
            var numeroCuentaProperty = cuentasList[0].GetType().GetProperty("NumeroCuenta");
            
            var numeroCuenta1 = (string)numeroCuentaProperty!.GetValue(cuentasList[0])!;
            var numeroCuenta2 = (string)numeroCuentaProperty!.GetValue(cuentasList[1])!;
            
            new[] { numeroCuenta1, numeroCuenta2 }.Should().Contain("001");
            new[] { numeroCuenta1, numeroCuenta2 }.Should().Contain("002");
        }

        #endregion
    }
}
