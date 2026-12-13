package restful.api;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;

/**
 * 连通性检查示例，仅用于确认 Tomcat 与 RESTEasy 路由是否正常。
 * 业务接口请使用 @POST。
 */
@Path("/my")
public class MyAPI {
    @GET
    @Path("/hello")
    public String hello() {
        return "hello, world!";
    }

    @GET
    @Path("/school")
    public String school() {
        return "My school";
    }
}
