using banco.Data;
using banco.Models;

namespace banco.Repository
{
    public class MovimientoRepository : Repository<Movimiento, int>, IMovimientoRepository
    {
        public MovimientoRepository(BancoContext context) : base(context)
        {
        }
    }
}
