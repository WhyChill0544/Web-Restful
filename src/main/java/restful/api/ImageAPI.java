package restful.api;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Response;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.util.Locale;

/**
 * 提供运行时上传图片的访问.
 * 文件存放在部署目录之外, 所以不能靠静态资源映射直接读到.
 * 只允许 categories/ 与 exhibits/ 下的 jpg/png/gif, 并拒绝任何路径越界.
 */
@Path("/image")
public class ImageAPI {

    @GET
    @Path("/{folder}/{name}")
    @Produces({"image/jpeg", "image/png", "image/gif"})
    public Response get(@PathParam("folder") String folder, @PathParam("name") String name) {
        if (!"categories".equals(folder) && !"exhibits".equals(folder))
            return Response.status(Response.Status.NOT_FOUND).build();
        if (name == null || name.contains("..") || name.contains("/") || name.contains("\\"))
            return Response.status(Response.Status.BAD_REQUEST).build();

        String lower = name.toLowerCase(Locale.ROOT);
        String type;
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) type = "image/jpeg";
        else if (lower.endsWith(".png")) type = "image/png";
        else if (lower.endsWith(".gif")) type = "image/gif";
        else return Response.status(Response.Status.NOT_FOUND).build();

        try {
            File root = new File(UploadAPI.ROOT);
            File file = new File(new File(root, folder), name);
            String canonicalRoot = root.getCanonicalPath();
            String canonicalFile = file.getCanonicalPath();
            if (!canonicalFile.startsWith(canonicalRoot + File.separator) || !file.isFile())
                return Response.status(Response.Status.NOT_FOUND).build();

            InputStream in = new FileInputStream(file);
            return Response.ok(in, type)
                    .header("Content-Length", file.length())
                    .header("Cache-Control", "max-age=86400")
                    .build();
        } catch (Exception e) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
    }
}
