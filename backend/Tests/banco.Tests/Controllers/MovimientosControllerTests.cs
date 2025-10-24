using Xunit;
using Moq;
using FluentAssertions;
using banco.Controllers;
using banco.Dtos;
using banco.Models;
using banco.Repository;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading.Tasks;

namespace banco.Tests.Controllers
{
    /// <summary>
    /// Unit tests for MovimientosController endpoints
    /// Tests validate transaction operations, balance calculations, and business rules
    /// </summary>
    public class MovimientosControllerTests
    {
        private readonly Mock<IMovimientoRepository> _mockMovimientoRepo;
        private readonly Mock<ICuentaRepository> _mockCuentaRepo;
        private readonly MovimientosController _controller;

        public MovimientosControllerTests()
        {
            _mockMovimientoRepo = new Mock<IMovimientoRepository>();
            _mockCuentaRepo = new Mock<ICuentaRepository>();
            _controller = new MovimientosController(_mockMovimientoRepo.Object, _mockCuentaRepo.Object);
        }

        #region GetMovimientos Tests

        [Fact]
        public async Task GetMovimientos_ReturnsAllActiveMovimientos_WhenNoFilterProvided()
        {
            // Arrange
            var movimientos = new List<Movimiento>
            {
                new Movimiento { Id = 1, NumeroCuenta = "001", TipoMovimiento = "credito", Valor = 100m, Saldo = 1100m, Estado = true, Fecha = DateTime.Now },
                new Movimiento { Id = 2, NumeroCuenta = "002", TipoMovimiento = "debito", Valor = -50m, Saldo = 950m, Estado = true, Fecha = DateTime.Now },
                new Movimiento { Id = 3, NumeroCuenta = "001", TipoMovimiento = "credito", Valor = 200m, Saldo = 1300m, Estado = false, Fecha = DateTime.Now }
            };

            _mockMovimientoRepo.Setup(r => r.GetAll()).ReturnsAsync(movimientos);

            // Act
            var result = await _controller.GetMovimientos(null);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<List<MovimientoDto>>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Movimientos obtenidos correctamente.");
            response.Data.Should().HaveCount(2); // Only active movimientos
        }

        [Fact]
        public async Task GetMovimientos_FiltersByNumeroCuenta_WhenProvided()
        {
            // Arrange - Test filtering by specific cuenta
            var movimientos = new List<Movimiento>
            {
                new Movimiento { Id = 1, NumeroCuenta = "001", TipoMovimiento = "credito", Valor = 100m, Saldo = 1100m, Estado = true, Fecha = DateTime.Now },
                new Movimiento { Id = 2, NumeroCuenta = "002", TipoMovimiento = "debito", Valor = -50m, Saldo = 950m, Estado = true, Fecha = DateTime.Now },
                new Movimiento { Id = 3, NumeroCuenta = "001", TipoMovimiento = "credito", Valor = 200m, Saldo = 1300m, Estado = true, Fecha = DateTime.Now }
            };

            _mockMovimientoRepo.Setup(r => r.GetAll()).ReturnsAsync(movimientos);

            // Act
            var result = await _controller.GetMovimientos("001");

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<List<MovimientoDto>>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Data.Should().HaveCount(2);
            response.Data.Should().OnlyContain(m => m.NumeroCuenta == "001");
        }

        #endregion

        #region GetMovimiento Tests

        [Fact]
        public async Task GetMovimiento_ReturnsMovimiento_WhenExists()
        {
            // Arrange
            var movimiento = new Movimiento 
            { 
                Id = 1, 
                NumeroCuenta = "001", 
                TipoMovimiento = "credito", 
                Valor = 100m, 
                Saldo = 1100m, 
                Estado = true, 
                Fecha = DateTime.Now 
            };

            _mockMovimientoRepo.Setup(r => r.GetById(1)).ReturnsAsync(movimiento);

            // Act
            var result = await _controller.GetMovimiento(1);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<MovimientoDto>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Movimiento obtenido correctamente.");
            response.Data.Should().NotBeNull();
            response.Data!.MovimientoId.Should().Be(1);
        }

        [Fact]
        public async Task GetMovimiento_ReturnsNotFound_WhenDoesNotExist()
        {
            // Arrange
            _mockMovimientoRepo.Setup(r => r.GetById(999)).ReturnsAsync((Movimiento?)null);

            // Act
            var result = await _controller.GetMovimiento(999);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<MovimientoDto>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Movimiento no encontrado.");
            response.Data.Should().BeNull();
        }

        #endregion

        #region PostMovimiento Tests

        [Fact]
        public async Task PostMovimiento_CreatesCredito_AndUpdatesSaldo()
        {
            // Arrange - Test credito increases balance
            var cuenta = new Cuenta 
            { 
                NumeroCuenta = "001", 
                SaldoInicial = 1000m, 
                SaldoActual = 1000m, 
                Estado = true 
            };

            var movimientoDto = new MovimientoDto
            {
                NumeroCuenta = "001",
                TipoMovimiento = "credito",
                Valor = 500m,
                Estado = true
            };

            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(cuenta);
            _mockMovimientoRepo.Setup(r => r.FindAsync(It.IsAny<Expression<Func<Movimiento, bool>>>()))
                .ReturnsAsync(new List<Movimiento>());
            _mockMovimientoRepo.Setup(r => r.Add(It.IsAny<Movimiento>())).Returns(Task.CompletedTask);
            _mockMovimientoRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            var result = await _controller.PostMovimiento(movimientoDto);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<MovimientoDto>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Movimiento creado correctamente.");
            response.Data.Should().NotBeNull();
            response.Data!.Saldo.Should().Be(1500m); // 1000 + 500
            response.Data.Valor.Should().Be(500m); // Positive for credito
            
            _mockMovimientoRepo.Verify(r => r.Add(It.Is<Movimiento>(m => 
                m.Valor == 500m && m.Saldo == 1500m)), Times.Once);
        }

        [Fact]
        public async Task PostMovimiento_CreatesDebito_WhenSufficientBalance()
        {
            // Arrange - Test debito with sufficient balance
            var cuenta = new Cuenta 
            { 
                NumeroCuenta = "001", 
                SaldoInicial = 1000m, 
                SaldoActual = 1000m, 
                Estado = true 
            };

            var movimientoDto = new MovimientoDto
            {
                NumeroCuenta = "001",
                TipoMovimiento = "debito",
                Valor = 300m,
                Estado = true
            };

            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(cuenta);
            _mockMovimientoRepo.Setup(r => r.FindAsync(It.IsAny<Expression<Func<Movimiento, bool>>>()))
                .ReturnsAsync(new List<Movimiento>());
            _mockMovimientoRepo.Setup(r => r.Add(It.IsAny<Movimiento>())).Returns(Task.CompletedTask);
            _mockMovimientoRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            var result = await _controller.PostMovimiento(movimientoDto);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<MovimientoDto>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Data.Should().NotBeNull();
            response.Data!.Saldo.Should().Be(700m); // 1000 - 300
            response.Data.Valor.Should().Be(-300m); // Negative for debito
        }

        [Fact]
        public async Task PostMovimiento_ReturnsError_WhenInsufficientBalance()
        {
            // Arrange - Test business rule: cannot overdraw
            var cuenta = new Cuenta 
            { 
                NumeroCuenta = "001", 
                SaldoInicial = 1000m, 
                SaldoActual = 500m, 
                Estado = true 
            };

            var movimientoDto = new MovimientoDto
            {
                NumeroCuenta = "001",
                TipoMovimiento = "debito",
                Valor = 600m, // More than available
                Estado = true
            };

            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(cuenta);
            _mockMovimientoRepo.Setup(r => r.FindAsync(It.IsAny<Expression<Func<Movimiento, bool>>>()))
                .ReturnsAsync(new List<Movimiento>());

            // Act
            var result = await _controller.PostMovimiento(movimientoDto);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Saldo no disponible.");
            
            _mockMovimientoRepo.Verify(r => r.Add(It.IsAny<Movimiento>()), Times.Never);
        }

        [Fact]
        public async Task PostMovimiento_ReturnsError_WhenDailyLimitExceeded()
        {
            // Arrange - Test business rule: daily withdrawal limit of 1000
            var cuenta = new Cuenta 
            { 
                NumeroCuenta = "001", 
                SaldoInicial = 5000m, 
                SaldoActual = 5000m, 
                Estado = true 
            };

            var today = DateTime.Today;
            var existingMovimientos = new List<Movimiento>
            {
                new Movimiento { Id = 1, NumeroCuenta = "001", TipoMovimiento = "debito", Valor = -800m, Fecha = today }
            };

            var movimientoDto = new MovimientoDto
            {
                NumeroCuenta = "001",
                TipoMovimiento = "debito",
                Valor = 300m, // 800 + 300 = 1100 > 1000 limit
                Estado = true
            };

            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(cuenta);
            _mockMovimientoRepo.Setup(r => r.FindAsync(It.IsAny<Expression<Func<Movimiento, bool>>>()))
                .ReturnsAsync(existingMovimientos);

            // Act
            var result = await _controller.PostMovimiento(movimientoDto);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Cupo diario excedido.");
            
            _mockMovimientoRepo.Verify(r => r.Add(It.IsAny<Movimiento>()), Times.Never);
        }

        #endregion

        #region PutMovimiento Tests

        [Fact]
        public async Task PutMovimiento_UpdatesMovimiento_AndRecalculatesAllSaldos()
        {
            // Arrange - Test that updating a movimiento recalculates all subsequent balances
            var cuenta = new Cuenta { NumeroCuenta = "001", SaldoInicial = 1000m, Estado = true };
            var existingMovimiento = new Movimiento 
            { 
                Id = 1, 
                NumeroCuenta = "001", 
                Valor = 100m, 
                TipoMovimiento = "credito", 
                Saldo = 1100m, 
                Estado = true,
                Fecha = DateTime.Now.AddDays(-2)
            };

            var allMovimientos = new List<Movimiento>
            {
                existingMovimiento,
                new Movimiento { Id = 2, NumeroCuenta = "001", Valor = -50m, TipoMovimiento = "debito", Saldo = 1050m, Estado = true, Fecha = DateTime.Now.AddDays(-1) }
            };

            var updatedDto = new MovimientoDto
            {
                MovimientoId = 1,
                NumeroCuenta = "001",
                Valor = 200m, // Changed from 100 to 200
                TipoMovimiento = "credito",
                Estado = true
            };

            _mockMovimientoRepo.Setup(r => r.GetById(1)).ReturnsAsync(existingMovimiento);
            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(cuenta);
            _mockMovimientoRepo.Setup(r => r.FindAsync(It.IsAny<Expression<Func<Movimiento, bool>>>()))
                .ReturnsAsync(allMovimientos);
            _mockMovimientoRepo.Setup(r => r.Update(It.IsAny<Movimiento>()));
            _mockMovimientoRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);
            _mockCuentaRepo.Setup(r => r.Update(It.IsAny<Cuenta>()));
            _mockCuentaRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            var result = await _controller.PutMovimiento(1, updatedDto);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Movimiento actualizado correctamente.");
            
            // Verify all movimientos were recalculated
            _mockMovimientoRepo.Verify(r => r.Update(It.IsAny<Movimiento>()), Times.AtLeast(2));
        }

        [Fact]
        public async Task PutMovimiento_ReturnsNotFound_WhenMovimientoDoesNotExist()
        {
            // Arrange
            var updatedDto = new MovimientoDto { MovimientoId = 999, Valor = 100m };
            _mockMovimientoRepo.Setup(r => r.GetById(999)).ReturnsAsync((Movimiento?)null);

            // Act
            var result = await _controller.PutMovimiento(999, updatedDto);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Movimiento no encontrado.");
        }

        #endregion

        #region DeleteMovimiento Tests

        [Fact]
        public async Task DeleteMovimiento_SoftDeletesAndRecalculatesSaldos()
        {
            // Arrange - Test that deleting a movimiento recalculates all balances
            var cuenta = new Cuenta { NumeroCuenta = "001", SaldoInicial = 1000m, Estado = true };
            var movimientoToDelete = new Movimiento 
            { 
                Id = 1, 
                NumeroCuenta = "001", 
                Valor = 100m, 
                Estado = true, 
                Fecha = DateTime.Now.AddDays(-2) 
            };

            var remainingMovimientos = new List<Movimiento>
            {
                new Movimiento { Id = 2, NumeroCuenta = "001", Valor = -50m, Estado = true, Fecha = DateTime.Now.AddDays(-1) }
            };

            _mockMovimientoRepo.Setup(r => r.GetById(1)).ReturnsAsync(movimientoToDelete);
            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(cuenta);
            _mockMovimientoRepo.Setup(r => r.FindAsync(It.IsAny<Expression<Func<Movimiento, bool>>>()))
                .ReturnsAsync(remainingMovimientos);
            _mockMovimientoRepo.Setup(r => r.Update(It.IsAny<Movimiento>()));
            _mockMovimientoRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);
            _mockCuentaRepo.Setup(r => r.Update(It.IsAny<Cuenta>()));
            _mockCuentaRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            var result = await _controller.DeleteMovimiento(1);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Movimiento eliminado correctamente.");
            
            // Verify soft delete (Estado set to false)
            _mockMovimientoRepo.Verify(r => r.Update(It.Is<Movimiento>(m => m.Id == 1 && m.Estado == false)), Times.Once);
            _mockMovimientoRepo.Verify(r => r.Delete(It.IsAny<Movimiento>()), Times.Never);
        }

        [Fact]
        public async Task DeleteMovimiento_ReturnsNotFound_WhenMovimientoDoesNotExist()
        {
            // Arrange
            _mockMovimientoRepo.Setup(r => r.GetById(999)).ReturnsAsync((Movimiento?)null);

            // Act
            var result = await _controller.DeleteMovimiento(999);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Movimiento no encontrado.");
        }

        #endregion
    }
}
