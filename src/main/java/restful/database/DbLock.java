package restful.database;

/**
 * 老师提供的 EM 只有一个共享的 EntityManager，不能被多个请求同时使用。
 * 所有访问 EM 的地方先取得这把锁，避免并发时互相关闭对方的结果集。
 */
public final class DbLock {

    public static final Object LOCK = new Object();

    private DbLock() {
    }
}
