package restful;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Persistence;

public class DatabaseCheck {
    public static void main(String[] args) {
        try (EntityManagerFactory factory = Persistence.createEntityManagerFactory("sqlserver");
             EntityManager manager = factory.createEntityManager()) {
            Object database = manager.createNativeQuery("SELECT DB_NAME()").getSingleResult();
            System.out.println("DB_OK:" + database);
        }
    }
}
