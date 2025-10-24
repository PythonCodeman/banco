using Xunit;
using Moq;
using FluentAssertions;
using banco.Controllers;
using banco.Dtos;
using banco.Models;
using banco.Repository;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace banco.Tests.Controllers
{
    /// <summary>
    /// Unit tests for CuentasController endpoints
    /// Tests validate account operations, balance management, and business rules
    /// </summary>
    public class CuentasControllerTests
    {
        private readonly Mock<IRepository<Cuenta, string>> _mockCuentaRepo;
        private readonly Mock<ILogger<CuentasController>> _mockLogger;
        private readonly CuentasController _controller;

        public CuentasControllerTests()
        {
            _mockCuentaRepo = new Mock<IRepository<Cuenta, string>>();
            _mockLogger = new Mock<ILogger<CuentasController>>();
            _controller = new CuentasController(_mockCuentaRepo.Object, _mockLogger.Object);
        }

        #region GetCuentas Tests

        [Fact]
        public async Task GetCuentas_ReturnsAllActiveCuentas_WhenNoFilterProvided()
        {
            // Arrange
            var cuentas = new List<Cuenta>
            {
                new Cuenta { NumeroCuenta = "001", ClienteId = 1, TipoCuenta = "ahorros", SaldoInicial = 1000m, SaldoActual = 1500m, Estado = true },
                new Cuenta { NumeroCuenta = "002", ClienteId = 2, TipoCuenta = "corriente", SaldoInicial = 2000m, SaldoActual = 1800m, Estado = true },
                new Cuenta { NumeroCuenta = "003", ClienteId = 1, TipoCuenta = "ahorros", SaldoInicial = 500m, SaldoActual = 500m, Estado = false }
            };

            _mockCuentaRepo.Setup(r => r.GetAll()).ReturnsAsync(cuentas);

            // Act
            var result = await _controller.GetCuentas(null);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<List<CuentaDto>>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cuentas obtenidas correctamente.");
            response.Data.Should().HaveCount(2); // Only active accounts
        }

        [Fact]
        public async Task GetCuentas_FiltersbyClienteId_WhenProvided()
        {
            // Arrange - Test filtering by specific cliente
            var cuentas = new List<Cuenta>
            {
                new Cuenta { NumeroCuenta = "001", ClienteId = 1, TipoCuenta = "ahorros", SaldoInicial = 1000m, SaldoActual = 1500m, Estado = true },
                new Cuenta { NumeroCuenta = "002", ClienteId = 2, TipoCuenta = "corriente", SaldoInicial = 2000m, SaldoActual = 1800m, Estado = true },
                new Cuenta { NumeroCuenta = "003", ClienteId = 1, TipoCuenta = "corriente", SaldoInicial = 500m, SaldoActual = 600m, Estado = true }
            };

            _mockCuentaRepo.Setup(r => r.GetAll()).ReturnsAsync(cuentas);

            // Act
            var result = await _controller.GetCuentas(1);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<List<CuentaDto>>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Data.Should().HaveCount(2);
            response.Data.Should().OnlyContain(c => c.ClienteId == 1);
        }

        #endregion

        #region GetCuenta Tests

        [Fact]
        public async Task GetCuenta_ReturnsCuenta_WhenExists()
        {
            // Arrange
            var cuenta = new Cuenta 
            { 
                NumeroCuenta = "001", 
                ClienteId = 1, 
                TipoCuenta = "ahorros", 
                SaldoInicial = 1000m, 
                SaldoActual = 1500m, 
                Estado = true 
            };

            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(cuenta);

            // Act
            var result = await _controller.GetCuenta("001");

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<CuentaDto>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cuenta obtenida correctamente.");
            response.Data.Should().NotBeNull();
            response.Data!.NumeroCuenta.Should().Be("001");
            response.Data.SaldoActual.Should().Be(1500m);
        }

        [Fact]
        public async Task GetCuenta_ReturnsNotFound_WhenCuentaDoesNotExist()
        {
            // Arrange
            _mockCuentaRepo.Setup(r => r.GetById("999")).ReturnsAsync((Cuenta?)null);

            // Act
            var result = await _controller.GetCuenta("999");

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<CuentaDto>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Cuenta no encontrada.");
            response.Data.Should().BeNull();
        }

        #endregion

        #region PostCuenta Tests

        [Fact]
        public async Task PostCuenta_CreatesCuenta_WithValidTipoCuentaAhorros()
        {
            // Arrange - Test valid account type "ahorros"
            var cuentaDto = new CuentaDto
            {
                NumeroCuenta = "NEW001",
                ClienteId = 1,
                TipoCuenta = "Ahorros", // Test case insensitivity
                SaldoInicial = 1000m,
                Estado = true
            };

            _mockCuentaRepo.Setup(r => r.Add(It.IsAny<Cuenta>())).Returns(Task.CompletedTask);
            _mockCuentaRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);
            _mockCuentaRepo.Setup(r => r.GetById("NEW001")).ReturnsAsync((Cuenta?)null);

            // Act
            var result = await _controller.PostCuenta(cuentaDto);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<CuentaDto>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cuenta creada correctamente.");
            response.Data.Should().NotBeNull();
            response.Data!.TipoCuenta.Should().Be("ahorros"); // Normalized to lowercase
            response.Data.SaldoActual.Should().Be(1000m); // SaldoActual = SaldoInicial
            
            _mockCuentaRepo.Verify(r => r.Add(It.Is<Cuenta>(c => c.TipoCuenta == "ahorros")), Times.Once);
        }

        [Fact]
        public async Task PostCuenta_ReturnsError_WithInvalidTipoCuenta()
        {
            // Arrange - Test business rule: only "ahorros" and "corriente" are valid
            var cuentaDto = new CuentaDto
            {
                NumeroCuenta = "NEW001",
                ClienteId = 1,
                TipoCuenta = "invalido",
                SaldoInicial = 1000m,
                Estado = true
            };

            // Act
            var result = await _controller.PostCuenta(cuentaDto);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Contain("TipoCuenta inválido");
            response.Message.Should().Contain("ahorros");
            response.Message.Should().Contain("corriente");
            
            _mockCuentaRepo.Verify(r => r.Add(It.IsAny<Cuenta>()), Times.Never);
        }

        #endregion

        #region PutCuenta Tests

        [Fact]
        public async Task PutCuenta_UpdatesCuenta_WithValidData()
        {
            // Arrange
            var existingCuenta = new Cuenta 
            { 
                NumeroCuenta = "001", 
                ClienteId = 1, 
                TipoCuenta = "ahorros", 
                SaldoInicial = 1000m, 
                Estado = true 
            };

            var updatedDto = new CuentaDto
            {
                NumeroCuenta = "001",
                ClienteId = 1,
                TipoCuenta = "corriente",
                SaldoInicial = 1500m,
                Estado = true
            };

            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(existingCuenta);
            _mockCuentaRepo.Setup(r => r.Update(It.IsAny<Cuenta>()));
            _mockCuentaRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            var result = await _controller.PutCuenta("001", updatedDto);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cuenta actualizada correctamente.");
            
            _mockCuentaRepo.Verify(r => r.Update(It.Is<Cuenta>(c => 
                c.TipoCuenta == "corriente" && c.SaldoInicial == 1500m)), Times.Once);
        }

        [Fact]
        public async Task PutCuenta_ReturnsError_WhenNumeroCuentaIsMismatched()
        {
            // Arrange - Test business rule: cannot change account number
            var existingCuenta = new Cuenta 
            { 
                NumeroCuenta = "001", 
                ClienteId = 1, 
                TipoCuenta = "ahorros", 
                SaldoInicial = 1000m, 
                Estado = true 
            };

            var updatedDto = new CuentaDto
            {
                NumeroCuenta = "002", // Different number
                ClienteId = 1,
                TipoCuenta = "corriente",
                SaldoInicial = 1500m,
                Estado = true
            };

            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(existingCuenta);

            // Act
            var result = await _controller.PutCuenta("001", updatedDto);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("El número de cuenta no puede ser modificado.");
            
            _mockCuentaRepo.Verify(r => r.Update(It.IsAny<Cuenta>()), Times.Never);
        }

        #endregion

        #region DeleteCuenta Tests

        [Fact]
        public async Task DeleteCuenta_SoftDeletesCuenta_WhenExists()
        {
            // Arrange - Soft delete sets Estado to false
            var cuenta = new Cuenta 
            { 
                NumeroCuenta = "001", 
                ClienteId = 1, 
                TipoCuenta = "ahorros", 
                SaldoInicial = 1000m, 
                Estado = true 
            };

            _mockCuentaRepo.Setup(r => r.GetById("001")).ReturnsAsync(cuenta);
            _mockCuentaRepo.Setup(r => r.Update(It.IsAny<Cuenta>()));
            _mockCuentaRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            var result = await _controller.DeleteCuenta("001");

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cuenta eliminada correctamente (borrado lógico).");
            
            // Verify soft delete
            _mockCuentaRepo.Verify(r => r.Update(It.Is<Cuenta>(c => c.Estado == false)), Times.Once);
            _mockCuentaRepo.Verify(r => r.Delete(It.IsAny<Cuenta>()), Times.Never);
        }

        [Fact]
        public async Task DeleteCuenta_ReturnsNotFound_WhenCuentaDoesNotExist()
        {
            // Arrange
            _mockCuentaRepo.Setup(r => r.GetById("999")).ReturnsAsync((Cuenta?)null);

            // Act
            var result = await _controller.DeleteCuenta("999");

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Cuenta no encontrada.");
        }

        #endregion
    }
}
