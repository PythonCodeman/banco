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
    public class ClientesController : ControllerBase
    {
        private readonly IRepository<Cliente, int> _clienteRepository;
        private readonly IRepository<Persona, int> _personaRepository;

        public ClientesController(IRepository<Cliente, int> clienteRepository, IRepository<Persona, int> personaRepository)
        {
            _clienteRepository = clienteRepository;
            _personaRepository = personaRepository;
        }

        // GET: api/Clientes
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ClienteDto>>> GetClientes()
        {
            var clientes = (await _clienteRepository.GetAll())
                .Where(c => c.Estado == true);
            var clienteDtos = new List<ClienteDto>();

            foreach (var cliente in clientes)
            {
                var persona = await _personaRepository.GetById(cliente.IdPersona);
                if (persona != null)
                {
                    clienteDtos.Add(new ClienteDto
                    {
                        ClienteId = cliente.Clienteid,
                        Nombre = persona.Nombre,
                        Genero = persona.Genero?.ToString() ?? string.Empty,
                        Edad = persona.Edad ?? 0,
                        Identificacion = persona.Identificacion,
                        Direccion = persona.Direccion,
                        Telefono = persona.Telefono,
                        ClienteEstado = cliente.Estado ?? true
                    });
                }
            }
            return Ok(new Dtos.ServiceResponse<List<ClienteDto>>
            {
                Success = true,
                Message = "Clientes obtenidos correctamente.",
                Data = clienteDtos,
                StatusCode = 200
            });
        }

        // GET: api/Clientes/5
        [HttpGet("{id}")]
        public async Task<ActionResult<ClienteDto>> GetCliente(int id)
        {
            var cliente = await _clienteRepository.GetById(id);
            if (cliente == null)
            {
                return Ok(new Dtos.ServiceResponse<ClienteDto>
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
                return Ok(new Dtos.ServiceResponse<ClienteDto>
                {
                    Success = false,
                    Message = "Persona no encontrada para el cliente.",
                    Data = null,
                    StatusCode = 404
                });
            }

            var clienteDto = new ClienteDto
            {
                ClienteId = cliente.Clienteid,
                Password = cliente.Password,
                Nombre = persona.Nombre,
                Genero = persona.Genero?.ToString() ?? string.Empty,
                Edad = persona.Edad ?? 0,
                Identificacion = persona.Identificacion,
                Direccion = persona.Direccion,
                Telefono = persona.Telefono,
                ClienteEstado = cliente.Estado ?? true
            };

            return Ok(new Dtos.ServiceResponse<ClienteDto>
            {
                Success = true,
                Message = "Cliente obtenido correctamente.",
                Data = clienteDto,
                StatusCode = 200
            });
        }

        // PUT: api/Clientes/5
        // To protect from overposting attacks, see https://go.microsoft.com/fwlink/?linkid=2123754
        [HttpPut("{id}")]
        public async Task<IActionResult> PutCliente(int id, ClienteDto clienteDto)
        {
            var cliente = await _clienteRepository.GetById(id);
            if (cliente == null)
            {
                return Ok(new Dtos.ServiceResponse<object>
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
                return Ok(new Dtos.ServiceResponse<object>
                {
                    Success = false,
                    Message = "Persona no encontrada para el cliente.",
                    Data = null,
                    StatusCode = 404
                });
            }

            persona.Nombre = clienteDto.Nombre;
            persona.Genero = !string.IsNullOrEmpty(clienteDto.Genero) ? clienteDto.Genero[0] : 'U';
            persona.Edad = clienteDto.Edad;
            persona.Identificacion = clienteDto.Identificacion;
            persona.Direccion = clienteDto.Direccion;
            persona.Telefono = clienteDto.Telefono;
            persona.Estado = clienteDto.ClienteEstado;

            if (!string.IsNullOrEmpty(clienteDto.Password))
            {
                cliente.Password = clienteDto.Password;
            }

            _personaRepository.Update(persona);
            cliente.Estado = clienteDto.ClienteEstado;
            _clienteRepository.Update(cliente);

            try
            {
                await _clienteRepository.SaveChanges();
                await _personaRepository.SaveChanges();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!await ClienteExists(id))
                {
                    return Ok(new Dtos.ServiceResponse<object>
                    {
                        Success = false,
                        Message = "Cliente no encontrado después de la excepción de concurrencia.",
                        Data = null,
                        StatusCode = 404
                    });
                }
                else
                {
                    throw;
                }
            }

            return Ok(new Dtos.ServiceResponse<object>
            {
                Success = true,
                Message = "Cliente actualizado correctamente.",
                Data = null,
                StatusCode = 200
            });
        }

        // POST: api/Clientes
        // To protect from overposting attacks, see https://go.microsoft.com/fwlink/?linkid=2123754
        [HttpPost]
        public async Task<ActionResult<ClienteDto>> PostCliente(ClienteDto clienteDto)
        {
            var persona = new Persona
            {
                Nombre = clienteDto.Nombre,
                Genero = !string.IsNullOrEmpty(clienteDto.Genero) ? clienteDto.Genero[0] : 'U',
                Edad = clienteDto.Edad,
                Identificacion = clienteDto.Identificacion,
                Direccion = clienteDto.Direccion,
                Telefono = clienteDto.Telefono,
                Estado = clienteDto.ClienteEstado
            };

            await _personaRepository.Add(persona);
            await _personaRepository.SaveChanges();

            var cliente = new Cliente
            {
                IdPersona = persona.Id,
                Password = string.IsNullOrEmpty(clienteDto.Password) ? "default_password" : clienteDto.Password,
                Estado = clienteDto.ClienteEstado,
                FechaCreacion = DateTime.Now
            };

            await _clienteRepository.Add(cliente);
            await _clienteRepository.SaveChanges();

            var createdClienteDto = new ClienteDto
            {
                ClienteId = cliente.Clienteid,
                Password = cliente.Password,
                Nombre = persona.Nombre,
                Genero = persona.Genero?.ToString() ?? string.Empty,
                Edad = persona.Edad ?? 0,
                Identificacion = persona.Identificacion,
                Direccion = persona.Direccion,
                Telefono = persona.Telefono,
                ClienteEstado = cliente.Estado ?? true
            };

            return Ok(new Dtos.ServiceResponse<ClienteDto>
            {
                Success = true,
                Message = "Cliente creado correctamente.",
                Data = createdClienteDto,
                StatusCode = 201
            });
        }

        // DELETE: api/Clientes/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCliente(int id)
        {
            var cliente = await _clienteRepository.GetById(id);
            if (cliente == null)
            {
                return Ok(new Dtos.ServiceResponse<object>
                {
                    Success = false,
                    Message = "Cliente no encontrado.",
                    Data = null,
                    StatusCode = 404
                });
            }

            cliente.Estado = false;
            _clienteRepository.Update(cliente);
            await _clienteRepository.SaveChanges();

            return Ok(new Dtos.ServiceResponse<object>
            {
                Success = true,
                Message = "Cliente eliminado correctamente (borrado lógico).",
                Data = null,
                StatusCode = 200
            });
        }

        // POST: api/Clientes/Authenticate
        [HttpPost("Authenticate")]
        public async Task<ActionResult<ClienteDto>> ValidaCliente([FromBody] Dtos.AuthRequest request)
        {
            var cliente = await _clienteRepository.GetById(request.Id);
            if (cliente == null || cliente.Estado == false)
            {
                return Ok(new Dtos.ServiceResponse<ClienteDto>
                {
                    Success = false,
                    Message = "Cliente no encontrado o inactivo.",
                    Data = null,
                    StatusCode = 401
                });
            }

            if (cliente.Password != request.Password)
            {
                return Ok(new Dtos.ServiceResponse<ClienteDto>
                {
                    Success = false,
                    Message = "Contraseña inválida.",
                    Data = null,
                    StatusCode = 401
                });
            }

            var persona = await _personaRepository.GetById(cliente.IdPersona);
            if (persona == null)
            {
                return Ok(new Dtos.ServiceResponse<ClienteDto>
                {
                    Success = false,
                    Message = "Persona no encontrada para el cliente.",
                    Data = null,
                    StatusCode = 404
                });
            }

            var clienteDto = new ClienteDto
            {
                ClienteId = cliente.Clienteid,
                Nombre = persona.Nombre,
                Genero = persona.Genero?.ToString() ?? string.Empty,
                Edad = persona.Edad ?? 0,
                Identificacion = persona.Identificacion,
                Direccion = persona.Direccion,
                Telefono = persona.Telefono,
                ClienteEstado = cliente.Estado ?? true
            };

            return Ok(new Dtos.ServiceResponse<ClienteDto>
            {
                Success = true,
                Message = "Cliente autenticado correctamente.",
                Data = clienteDto,
                StatusCode = 200
            });
        }

        private async Task<bool> ClienteExists(int id)
        {
            return await _clienteRepository.GetById(id) != null;
        }
    }
}
