package restful.api;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;

/**
 * 连通性检查示例，仅用于确认 Tomcat 与 RESTEasy 路由是否正常。
 * 业务接口请使用 @POST。
 */
@Path("/test")
public class TestAPI {
    @GET
    @Path("/hello")
    public String hello() {
        return "Hello";
    }
}
