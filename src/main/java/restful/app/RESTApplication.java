package restful.app;

import jakarta.ws.rs.ApplicationPath;
import jakarta.ws.rs.core.Application;
import restful.database.EM;

import java.util.logging.Logger;

@ApplicationPath("/api")
public class RESTApplication extends Application {

    public RESTApplication() {
        try {
            EM.initialize();
        } catch (RuntimeException e) {
            Logger.getLogger(RESTApplication.class.getName()).warning("数据库初始化失败，请检查 SQL Server 和 persistence.xml，查询时将重试。");
        }
    }
}

