package restful.api;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;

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
