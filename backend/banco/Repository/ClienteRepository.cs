using banco.Data;
using banco.Models;

namespace banco.Repository
{
    public class ClienteRepository : Repository<Cliente, int>, IClienteRepository
    {
        public ClienteRepository(BancoContext context) : base(context)
        {
        }
    }
}
