using banco.Data;
using banco.Models;

namespace banco.Repository
{
    public class CuentaRepository : Repository<Cuenta, string>, ICuentaRepository
    {
        public CuentaRepository(BancoContext context) : base(context)
        {
        }
    }
}
