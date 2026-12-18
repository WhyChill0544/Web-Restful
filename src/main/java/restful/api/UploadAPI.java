package restful.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import org.jboss.resteasy.plugins.providers.multipart.InputPart;
import org.jboss.resteasy.plugins.providers.multipart.MultipartFormDataInput;
import restful.bean.Result;
import restful.database.DbLock;
import restful.database.EM;
import restful.entity.Category;
import restful.entity.Exhibit;

import jakarta.persistence.EntityManager;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.nio.file.Files;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * 分类图标与展品图片上传.
 * 按第 12.1 节框架使用 MultipartFormDataInput, 文件名由服务端生成.
 *
 * 写入顺序: 先完整校验(大小 + 能否解码成图片), 再落盘, 最后提交事务.
 * 事务失败时删除刚落盘的新文件, 数据库保持原值, 页面仍能用旧图.
 */
@Path("/upload")
public class UploadAPI {

    /** 上传文件放在部署目录之外, 避免重新部署丢失 */
    static final String ROOT = System.getProperty("user.home")
            + File.separator + "Web-restful-data";

    private static final long MAX_BYTES = 5L * 1024 * 1024;

    @POST
    @Path("/category")
    @Consumes("multipart/form-data")
    @Produces("application/json;charset=UTF-8")
    public Result uploadCategory(MultipartFormDataInput data,
                                 @Context HttpServletRequest httpServletRequest) {
        long id;
        byte[] bytes;
        try {
            id = readId(data);
            if (id <= 0) return new Result(2, "缺少分类 ID", null, "");
            // 图片读取与校验放在锁外, 不占着共享 EntityManager 做慢 IO
            bytes = readImageBytes(data);
        } catch (IllegalArgumentException e) {
            return new Result(2, e.getMessage(), null, "");
        } catch (Exception e) {
            return new Result(1, "上传失败，请稍后重试", null, "");
        }

        String newKey = null;
        String oldKey = null;
        Result result;
        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                Category entity = em.find(Category.class, id);
                if (entity == null)
                    return new Result(4, "分类不存在，请刷新后重试", null, "");

                newKey = storeImage(bytes, "categories");
                oldKey = entity.getIcon();
                entity.setIcon(newKey);
                em.merge(entity);
                em.getTransaction().commit();

                result = new Result(0, "图标已上传", entity, "");
            } catch (IllegalArgumentException e) {
                discard(newKey);
                return new Result(2, e.getMessage(), null, "");
            } catch (Exception e) {
                discard(newKey);
                return new Result(1, "上传失败，请稍后重试", null, "");
            } finally {
                CategoryAPI.rollback(em);
            }
        }
        deleteReplacedFile(oldKey, newKey);
        return result;
    }

    @POST
    @Path("/exhibit")
    @Consumes("multipart/form-data")
    @Produces("application/json;charset=UTF-8")
    public Result uploadExhibit(MultipartFormDataInput data,
                                @Context HttpServletRequest httpServletRequest) {
        long id;
        long categoryId;
        byte[] bytes;
        try {
            id = readId(data);
            if (id <= 0) return new Result(2, "缺少展品 ID", null, "");
            // 分类归属是必填项, 缺失或格式错误时直接拒绝, 不读图也不落盘
            categoryId = readRequiredCategoryId(data);
            bytes = readImageBytes(data);
        } catch (IllegalArgumentException e) {
            return new Result(2, e.getMessage(), null, "");
        } catch (Exception e) {
            return new Result(1, "上传失败，请稍后重试", null, "");
        }

        String newKey = null;
        String oldKey = null;
        Result result;
        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                Exhibit entity = em.find(Exhibit.class, id);
                if (entity == null)
                    return new Result(4, "展品不存在，请刷新后重试", null, "");

                // 分类归属必须与展品真实归属一致
                if (!Long.valueOf(categoryId).equals(entity.getCategoryId()))
                    return new Result(5, "展品不属于当前分类，请刷新后重试", null, "");

                newKey = storeImage(bytes, "exhibits");
                oldKey = entity.getPhoto();
                entity.setPhoto(newKey);
                em.merge(entity);
                em.getTransaction().commit();

                result = new Result(0, "图片已上传", entity, "");
            } catch (IllegalArgumentException e) {
                discard(newKey);
                return new Result(2, e.getMessage(), null, "");
            } catch (Exception e) {
                discard(newKey);
                return new Result(1, "上传失败，请稍后重试", null, "");
            } finally {
                CategoryAPI.rollback(em);
            }
        }
        deleteReplacedFile(oldKey, newKey);
        return result;
    }

    /** 读取表单里的 id 字段 */
    private long readId(MultipartFormDataInput data) {
        Map<String, List<InputPart>> form = data.getFormDataMap();
        List<InputPart> parts = form.get("id");
        if (parts == null || parts.isEmpty()) return 0;
        try {
            String raw = parts.get(0).getBodyAsString();
            return raw == null ? 0 : Long.parseLong(raw.trim());
        } catch (Exception e) {
            return 0;
        }
    }

    /**
     * 读取表单里必填的 categoryId 字段, 必须是正整数.
     * 缺失、空值、非数字或非正数都抛出 IllegalArgumentException 由调用方转成可读提示.
     */
    private long readRequiredCategoryId(MultipartFormDataInput data) {
        Map<String, List<InputPart>> form = data.getFormDataMap();
        List<InputPart> parts = form.get("categoryId");
        if (parts == null || parts.isEmpty())
            throw new IllegalArgumentException("缺少分类 ID");
        String raw;
        try {
            raw = parts.get(0).getBodyAsString();
        } catch (Exception e) {
            throw new IllegalArgumentException("分类 ID 格式不正确");
        }
        if (raw == null || raw.trim().isEmpty())
            throw new IllegalArgumentException("缺少分类 ID");
        long value;
        try {
            value = Long.parseLong(raw.trim());
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("分类 ID 必须为正整数");
        }
        if (value <= 0)
            throw new IllegalArgumentException("分类 ID 必须为正整数");
        return value;
    }

    /**
     * 读出文件字节并确认它真的是一张图片.
     * 只看 MIME 或文件名不够: 损坏或伪造的文件也能通过那层检查,
     * 一旦入库就会替换掉原有图片, 页面显示成破图.
     */
    private byte[] readImageBytes(MultipartFormDataInput data) throws Exception {
        Map<String, List<InputPart>> form = data.getFormDataMap();
        List<InputPart> parts = form.get("file");
        if (parts == null || parts.isEmpty())
            throw new IllegalArgumentException("请选择要上传的图片");

        InputPart part = parts.get(0);

        // 先按 MIME 与文件名做个快速筛选, 不通过就不必读流
        String declared = part.getMediaType() == null ? null : part.getMediaType().toString();
        if (safeExtension(declared, headerOf(part)) == null)
            throw new IllegalArgumentException("只支持 JPG、PNG、GIF 图片");

        byte[] bytes;
        // 边读边计数, 超限立即中断, 不把整个大文件写进内存或磁盘
        try (InputStream in = part.getBody(InputStream.class, null)) {
            if (in == null) throw new IllegalArgumentException("请选择要上传的图片");
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            long total = 0;
            int n;
            while ((n = in.read(chunk)) != -1) {
                total += n;
                if (total > MAX_BYTES) throw new IllegalArgumentException("图片不能超过 5 MB");
                buf.write(chunk, 0, n);
            }
            bytes = buf.toByteArray();
        }

        if (bytes.length == 0) throw new IllegalArgumentException("图片文件是空的");

        // 真正解码一次, 证明内容可用且是受支持的图片
        BufferedImage probe;
        try {
            probe = ImageIO.read(new ByteArrayInputStream(bytes));
        } catch (Exception e) {
            throw new IllegalArgumentException("图片无法读取，可能已损坏，请换一张");
        }
        if (probe == null || probe.getWidth() <= 0 || probe.getHeight() <= 0)
            throw new IllegalArgumentException("图片无法解码，请确认是有效的 JPG、PNG 或 GIF");

        return bytes;
    }

    /** 校验通过后落盘, 返回数据库里保存的键 (带 upload: 前缀) */
    private String storeImage(byte[] bytes, String subDir) throws Exception {
        File dir = new File(ROOT, subDir);
        if (!dir.exists() && !dir.mkdirs()) throw new IllegalStateException("无法创建上传目录");

        String fileName = UUID.randomUUID().toString().replace("-", "") + sniffExtension(bytes);
        File target = new File(dir, fileName);

        try {
            Files.write(target.toPath(), bytes);
        } catch (Exception e) {
            target.delete();
            throw e;
        }

        return "upload:" + subDir + "/" + fileName;
    }

    /**
     * 失败时删掉刚落盘的新文件.
     * 数据库没更新, 磁盘也不该留下这张图, 否则会越积越多.
     */
    private void discard(String key) {
        if (key == null) return;
        deleteReplacedFile(key, null);
    }

    /**
     * 换图成功后删除被替换下来的旧上传文件, 避免文件越积越多.
     * 只删本程序生成的 upload: 键; 随项目发布的图片一律不碰.
     */
    private void deleteReplacedFile(String oldKey, String newKey) {
        if (oldKey == null || oldKey.equals(newKey)) return;
        deleteUploadFile(oldKey);
    }

    /**
     * 删除一条 upload: 键对应的磁盘文件; 非 upload: 键或路径越界一律不碰.
     * 供删除展品、删除分类与换图清理共同调用.
     */
    static void deleteUploadFile(String key) {
        if (key == null || !key.startsWith("upload:")) return;
        try {
            String rel = key.substring("upload:".length());
            if (rel.contains("..")) return;
            File old = new File(ROOT, rel);
            String rootPath = new File(ROOT).getCanonicalPath();
            if (old.getCanonicalPath().startsWith(rootPath) && old.isFile()) old.delete();
        } catch (Exception ignored) {
            // 清理失败不影响主流程结果
        }
    }

    private String headerOf(InputPart part) {
        return part.getHeaders().getFirst("Content-Disposition");
    }

    /** 只允许已知图片后缀, 防止路径越界与可执行文件 */
    private String safeExtension(String contentType, String contentDisposition) {
        String ct = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT);
        if (ct.contains("jpeg") || ct.contains("jpg")) return ".jpg";
        if (ct.contains("png")) return ".png";
        if (ct.contains("gif")) return ".gif";
        if (contentDisposition != null) {
            String lower = contentDisposition.toLowerCase(Locale.ROOT);
            if (lower.contains(".jpg") || lower.contains(".jpeg")) return ".jpg";
            if (lower.contains(".png")) return ".png";
            if (lower.contains(".gif")) return ".gif";
        }
        return null;
    }

    /**
     * 按实际内容决定后缀, 不依赖浏览器传来的名字.
     * 只返回 ImageAPI 认识的三种后缀, 否则传上去也读不出来.
     */
    private String sniffExtension(byte[] b) {
        if (b.length >= 4 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8) return ".jpg";
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return ".png";
        if (b.length >= 6 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F') return ".gif";
        throw new IllegalArgumentException("只支持 JPG、PNG、GIF 图片");
    }
}
