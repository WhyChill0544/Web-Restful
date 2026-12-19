package restful.database;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Persistence;

public class EM {

    private static EntityManager entityManager;

    // 部署时建立连接，不提前开启事务。若数据库尚未就绪，后续请求可以重试。
    public static synchronized void initialize() {
        if (entityManager == null)
            entityManager = Persistence.createEntityManagerFactory("sqlserver").createEntityManager();
    }

    public static EntityManager getEntityManager() {
        initialize();
        synchronized (EntityManager.class) {
            if (entityManager.getTransaction().isActive() &&
                    entityManager.getTransaction().getRollbackOnly())
                entityManager.getTransaction().rollback();
            if (!entityManager.getTransaction().isActive())
                entityManager.getTransaction().begin();
        }
        return entityManager;
    }

    public static Boolean test(){
        return EM.getEntityManager().isOpen();
    }
    public static void main(String[] args) {
        System.out.println(EM.getEntityManager().isOpen());
    }
}