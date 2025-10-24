using Xunit;
using Moq;
using FluentAssertions;
using banco.Controllers;
using banco.Dtos;
using banco.Models;
using banco.Repository;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System.Security.Cryptography;
using System.Text;

namespace banco.Tests.Controllers
{
    /// <summary>
    /// Unit tests for ClientesController endpoints
    /// Tests verify business logic, validation, and response structure
    /// </summary>
    public class ClientesControllerTests
    {
        private readonly Mock<IRepository<Cliente, int>> _mockClienteRepo;
        private readonly Mock<IRepository<Persona, int>> _mockPersonaRepo;
        private readonly ClientesController _controller;

        public ClientesControllerTests()
        {
            _mockClienteRepo = new Mock<IRepository<Cliente, int>>();
            _mockPersonaRepo = new Mock<IRepository<Persona, int>>();
            _controller = new ClientesController(_mockClienteRepo.Object, _mockPersonaRepo.Object);
        }

        // Helper: simulate frontend MD5 hashing (lowercase hex)
        private static string Md5(string input)
        {
            using var md5 = MD5.Create();
            var bytes = md5.ComputeHash(Encoding.UTF8.GetBytes(input));
            var sb = new StringBuilder();
            foreach (var b in bytes) sb.Append(b.ToString("x2"));
            return sb.ToString();
        }

        #region GetClientes Tests

        [Fact]
        public async Task GetClientes_ReturnsServiceResponse_WithAllActiveClientes()
        {
            // Arrange - Setup test data
            var clientes = new List<Cliente>
            {
                new Cliente { Clienteid = 1, IdPersona = 1, Estado = true, Password = "hash1" },
                new Cliente { Clienteid = 2, IdPersona = 2, Estado = true, Password = "hash2" },
                new Cliente { Clienteid = 3, IdPersona = 3, Estado = false, Password = "hash3" } // Inactive
            };

            var personas = new List<Persona>
            {
                new Persona { Id = 1, Nombre = "Juan Pérez", Genero = 'M', Edad = 30, Identificacion = "001", Direccion = "Calle 1", Telefono = "111" },
                new Persona { Id = 2, Nombre = "María García", Genero = 'F', Edad = 25, Identificacion = "002", Direccion = "Calle 2", Telefono = "222" }
            };

            _mockClienteRepo.Setup(r => r.GetAll()).ReturnsAsync(clientes);
            _mockPersonaRepo.Setup(r => r.GetById(1)).ReturnsAsync(personas[0]);
            _mockPersonaRepo.Setup(r => r.GetById(2)).ReturnsAsync(personas[1]);

            // Act - Execute the endpoint
            var result = await _controller.GetClientes();

            // Assert - Verify results
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<List<ClienteDto>>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Clientes obtenidos correctamente.");
            response.Data.Should().HaveCount(2); // Only active clientes
            response.Data.Should().Contain(c => c.Nombre == "Juan Pérez");
            response.Data.Should().Contain(c => c.Nombre == "María García");
        }

        [Fact]
        public async Task GetClientes_ReturnsEmptyList_WhenNoActiveClientes()
        {
            // Arrange - Setup empty or all inactive clientes
            var clientes = new List<Cliente>
            {
                new Cliente { Clienteid = 1, IdPersona = 1, Estado = false, Password = "hash1" }
            };

            _mockClienteRepo.Setup(r => r.GetAll()).ReturnsAsync(clientes);

            // Act
            var result = await _controller.GetClientes();

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<List<ClienteDto>>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Data.Should().BeEmpty();
        }

        #endregion

        #region GetCliente Tests

        [Fact]
        public async Task GetCliente_ReturnsClienteDto_WhenClienteExists()
        {
            // Arrange
            var cliente = new Cliente { Clienteid = 1, IdPersona = 1, Estado = true, Password = "hash123" };
            var persona = new Persona 
            { 
                Id = 1, 
                Nombre = "Juan Pérez", 
                Genero = 'M', 
                Edad = 30, 
                Identificacion = "001", 
                Direccion = "Calle 1", 
                Telefono = "111" 
            };

            _mockClienteRepo.Setup(r => r.GetById(1)).ReturnsAsync(cliente);
            _mockPersonaRepo.Setup(r => r.GetById(1)).ReturnsAsync(persona);

            // Act
            var result = await _controller.GetCliente(1);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<ClienteDto>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cliente obtenido correctamente.");
            response.Data.Should().NotBeNull();
            response.Data!.ClienteId.Should().Be(1);
            response.Data.Nombre.Should().Be("Juan Pérez");
        }

        [Fact]
        public async Task GetCliente_ReturnsNotFound_WhenClienteDoesNotExist()
        {
            // Arrange
            _mockClienteRepo.Setup(r => r.GetById(999)).ReturnsAsync((Cliente?)null);

            // Act
            var result = await _controller.GetCliente(999);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<ClienteDto>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Cliente no encontrado.");
            response.Data.Should().BeNull();
            response.StatusCode.Should().Be(404);
        }

        #endregion

        #region PostCliente Tests

        [Fact]
        public async Task PostCliente_CreatesCliente_WithValidData()
        {
            // Arrange
            var clienteDto = new ClienteDto
            {
                Nombre = "Pedro López",
                Genero = "M",
                Edad = 35,
                Identificacion = "003",
                Direccion = "Calle 3",
                Telefono = "333",
                Password = "password123",
                ClienteEstado = true
            };

            _mockPersonaRepo.Setup(r => r.Add(It.IsAny<Persona>())).Returns(Task.CompletedTask);
            _mockPersonaRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);
            _mockClienteRepo.Setup(r => r.Add(It.IsAny<Cliente>())).Returns(Task.CompletedTask);
            _mockClienteRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            var result = await _controller.PostCliente(clienteDto);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<ClienteDto>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cliente creado correctamente.");
            response.Data.Should().NotBeNull();
            response.Data!.Nombre.Should().Be("Pedro López");
            
            // Verify repository methods were called
            _mockPersonaRepo.Verify(r => r.Add(It.IsAny<Persona>()), Times.Once);
            _mockClienteRepo.Verify(r => r.Add(It.IsAny<Cliente>()), Times.Once);
        }

        [Fact]
        public async Task PostCliente_PersistsProvidedMd5Hash_AsPassword()
        {
            // Arrange - frontend sends MD5 of the password
            var providedMd5 = Md5("plainpassword");
            var clienteDto = new ClienteDto
            {
                Nombre = "Test User",
                Genero = "M",
                Edad = 25,
                Identificacion = "TEST001",
                Direccion = "Test Address",
                Telefono = "12345",
                Password = providedMd5,
                ClienteEstado = true
            };

            Cliente? capturedCliente = null;
            _mockClienteRepo.Setup(r => r.Add(It.IsAny<Cliente>()))
                .Callback<Cliente>(c => capturedCliente = c)
                .Returns(Task.CompletedTask);
            _mockPersonaRepo.Setup(r => r.Add(It.IsAny<Persona>())).Returns(Task.CompletedTask);
            _mockPersonaRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);
            _mockClienteRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            await _controller.PostCliente(clienteDto);

            // Assert - Backend should persist the provided MD5 without re-hashing
            capturedCliente.Should().NotBeNull();
            capturedCliente!.Password.Should().Be(providedMd5);
            capturedCliente.Password!.Length.Should().Be(32);
            capturedCliente.Password!.All(c => (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f')).Should().BeTrue();
        }

        #endregion

        #region PutCliente Tests

        [Fact]
        public async Task PutCliente_UpdatesCliente_WithValidData()
        {
            // Arrange
            var existingCliente = new Cliente { Clienteid = 1, IdPersona = 1, Estado = true, Password = "oldhash" };
            var existingPersona = new Persona { Id = 1, Nombre = "Old Name", Genero = 'M', Edad = 30, Identificacion = "001", Direccion = "Old Address", Telefono = "111" };
            
            var updatedDto = new ClienteDto
            {
                ClienteId = 1,
                Nombre = "Updated Name",
                Genero = "M",
                Edad = 31,
                Identificacion = "001",
                Direccion = "New Address",
                Telefono = "999",
                ClienteEstado = true
            };

            _mockClienteRepo.Setup(r => r.GetById(1)).ReturnsAsync(existingCliente);
            _mockPersonaRepo.Setup(r => r.GetById(1)).ReturnsAsync(existingPersona);
            _mockPersonaRepo.Setup(r => r.Update(It.IsAny<Persona>()));
            _mockClienteRepo.Setup(r => r.Update(It.IsAny<Cliente>()));
            _mockPersonaRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);
            _mockClienteRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            var result = await _controller.PutCliente(1, updatedDto);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cliente actualizado correctamente.");
            
            _mockPersonaRepo.Verify(r => r.Update(It.Is<Persona>(p => p.Nombre == "Updated Name")), Times.Once);
        }

        [Fact]
        public async Task PutCliente_ReturnsNotFound_WhenClienteDoesNotExist()
        {
            // Arrange
            var updateDto = new ClienteDto { ClienteId = 999, Nombre = "Test" };
            _mockClienteRepo.Setup(r => r.GetById(999)).ReturnsAsync((Cliente?)null);

            // Act
            var result = await _controller.PutCliente(999, updateDto);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Cliente no encontrado.");
        }

        #endregion

        #region DeleteCliente Tests

        [Fact]
        public async Task DeleteCliente_SoftDeletesCliente_WhenExists()
        {
            // Arrange - Soft delete should set Estado to false, not remove from DB
            var cliente = new Cliente { Clienteid = 1, IdPersona = 1, Estado = true, Password = "hash" };
            _mockClienteRepo.Setup(r => r.GetById(1)).ReturnsAsync(cliente);
            _mockClienteRepo.Setup(r => r.Update(It.IsAny<Cliente>()));
            _mockClienteRepo.Setup(r => r.SaveChanges()).Returns(Task.CompletedTask);

            // Act
            var result = await _controller.DeleteCliente(1);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cliente eliminado correctamente (borrado lógico).");
            
            // Verify soft delete (Update called, not Delete)
            _mockClienteRepo.Verify(r => r.Update(It.Is<Cliente>(c => c.Estado == false)), Times.Once);
            _mockClienteRepo.Verify(r => r.Delete(It.IsAny<Cliente>()), Times.Never);
        }

        [Fact]
        public async Task DeleteCliente_ReturnsNotFound_WhenClienteDoesNotExist()
        {
            // Arrange
            _mockClienteRepo.Setup(r => r.GetById(999)).ReturnsAsync((Cliente?)null);

            // Act
            var result = await _controller.DeleteCliente(999);

            // Assert
            var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<object>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Cliente no encontrado.");
        }

        #endregion

        #region Authenticate Tests

        [Fact]
        public async Task Authenticate_ReturnsClienteDto_WithValidMd5Credentials()
        {
            // Arrange
            var md5 = Md5("correctpassword");
            var cliente = new Cliente { Clienteid = 1, IdPersona = 1, Estado = true, Password = md5 };
            var persona = new Persona { Id = 1, Nombre = "Juan Pérez", Genero = 'M', Edad = 30, Identificacion = "001", Direccion = "Calle 1", Telefono = "111" };

            var authRequest = new AuthRequest { Id = 1, Password = md5 };

            _mockClienteRepo.Setup(r => r.GetById(1)).ReturnsAsync(cliente);
            _mockPersonaRepo.Setup(r => r.GetById(1)).ReturnsAsync(persona);

            // Act
            var result = await _controller.ValidaCliente(authRequest);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<ClienteDto>>().Subject;
            
            response.Success.Should().BeTrue();
            response.Message.Should().Be("Cliente autenticado correctamente.");
            response.Data.Should().NotBeNull();
            response.Data!.ClienteId.Should().Be(1);
        }

        [Fact]
        public async Task Authenticate_ReturnsUnauthorized_WithInvalidMd5Password()
        {
            // Arrange
            var md5 = Md5("correctpassword");
            var cliente = new Cliente { Clienteid = 1, IdPersona = 1, Estado = true, Password = md5 };

            var authRequest = new AuthRequest { Id = 1, Password = Md5("wrongpassword") };

            _mockClienteRepo.Setup(r => r.GetById(1)).ReturnsAsync(cliente);

            // Act
            var result = await _controller.ValidaCliente(authRequest);

            // Assert
            var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
            var response = okResult.Value.Should().BeOfType<ServiceResponse<ClienteDto>>().Subject;
            
            response.Success.Should().BeFalse();
            response.Message.Should().Be("Contraseña inválida.");
            response.Data.Should().BeNull();
            response.StatusCode.Should().Be(401);
        }

        #endregion
    }
}
