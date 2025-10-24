using System.Collections.Generic;
using System.Linq.Expressions;
using System.Threading.Tasks;

namespace banco.Repository
{
    public interface IRepository<T, TKey> where T : class
    {
        Task<IEnumerable<T>> GetAll();
        Task<T> GetById(TKey id);
        Task Add(T entity);
        void Update(T entity);
        void Delete(T entity);
        Task SaveChanges();

        Task<IEnumerable<T>> FindAsync(Expression<Func<T, bool>> predicate);
    }
}
