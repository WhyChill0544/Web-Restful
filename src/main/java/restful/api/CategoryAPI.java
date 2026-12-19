package restful.api;

import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import restful.bean.Result;
import restful.database.DbLock;
import restful.database.EM;
import restful.entity.Category;

import jakarta.persistence.EntityManager;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 分类查询、新增、修改、删除.
 * 普通操作用 POST + JSON, 图标上传走 multipart, 见 UploadAPI.
 */
@Path("/category")
public class CategoryAPI {

    /** 与 T_Category 的列长度一致, 在保存前拦截超长输入 */
    private static final int CODE_MAX = 20;
    private static final int TITLE_MAX = 50;

    @POST
    @Path("/list")
    @Consumes("application/json;charset=UTF-8")
    @Produces("application/json;charset=UTF-8")
    public Result list() {
        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                List<Category> result = em.createNamedQuery("Category.findAll", Category.class)
                        .getResultList();
                // 只取分类 ID 和图片键，按展板顺序选出每类第一张有图的展品。
                Map<Long, Category> categories = new HashMap<>();
                for (Category category : result)
                    categories.put(category.getId(), category);
                List<Object[]> photos = em.createNamedQuery("Exhibit.navPhotos", Object[].class)
                        .getResultList();
                for (Object[] row : photos) {
                    Category category = categories.get(row[0]);
                    if (category != null)
                        category.includeExhibit((String) row[1]);
                }
                return new Result(0, "查询成功", result, "");
            } catch (Exception e) {
                return new Result(1, "读取分类失败，请稍后重试", null, "");
            } finally {
                finishRead(em);
            }
        }
    }

    @POST
    @Path("/add")
    @Consumes("application/json;charset=UTF-8")
    @Produces("application/json;charset=UTF-8")
    public Result add(Category form) {
        String code = trim(form.getCode());
        String title = trim(form.getTitle());
        if (code.isEmpty())
            return new Result(2, "分类编号不能为空", null, "");
        if (title.isEmpty())
            return new Result(2, "分类标题不能为空", null, "");
        if (code.length() > CODE_MAX)
            return new Result(2, "分类编号不能超过 " + CODE_MAX + " 个字符", null, "");
        if (title.length() > TITLE_MAX)
            return new Result(2, "分类标题不能超过 " + TITLE_MAX + " 个字符", null, "");

        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                List<Category> same = em.createNamedQuery("Category.findByCode", Category.class)
                        .setParameter("code", code).getResultList();
                if (!same.isEmpty())
                    return new Result(3, "分类编号 " + code + " 已存在", null, "");

                Category entity = new Category();
                entity.setCode(code);
                entity.setTitle(title);
                // 新增不选图时使用随项目发布的默认图标
                entity.setIcon("builtin:default.svg");
                entity = em.merge(entity);
                em.persist(entity);
                em.getTransaction().commit();

                return new Result(0, "分类已添加", entity, "");
            } catch (Exception e) {
                return new Result(1, "添加分类失败，请稍后重试", null, "");
            } finally {
                rollback(em);
            }
        }
    }

    @POST
    @Path("/update")
    @Consumes("application/json;charset=UTF-8")
    @Produces("application/json;charset=UTF-8")
    public Result update(Category form) {
        if (form.getId() <= 0)
            return new Result(2, "缺少分类 ID", null, "");
        String code = trim(form.getCode());
        String title = trim(form.getTitle());
        if (code.isEmpty())
            return new Result(2, "分类编号不能为空", null, "");
        if (title.isEmpty())
            return new Result(2, "分类标题不能为空", null, "");
        if (code.length() > CODE_MAX)
            return new Result(2, "分类编号不能超过 " + CODE_MAX + " 个字符", null, "");
        if (title.length() > TITLE_MAX)
            return new Result(2, "分类标题不能超过 " + TITLE_MAX + " 个字符", null, "");

        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                Category entity = em.find(Category.class, form.getId());
                if (entity == null)
                    return new Result(4, "分类不存在，请刷新后重试", null, "");

                List<Category> same = em.createNamedQuery("Category.findByCode", Category.class)
                        .setParameter("code", code).getResultList();
                if (!same.isEmpty() && same.get(0).getId() != entity.getId())
                    return new Result(3, "分类编号 " + code + " 已被其他分类使用", null, "");

                entity.setCode(code);
                entity.setTitle(title);
                // 更新不改图标, 换图走上传接口
                em.persist(em.merge(entity));
                em.getTransaction().commit();

                return new Result(0, "分类已更新", entity, "");
            } catch (Exception e) {
                return new Result(1, "更新分类失败，请稍后重试", null, "");
            } finally {
                rollback(em);
            }
        }
    }

    @POST
    @Path("/delete")
    @Consumes("application/json;charset=UTF-8")
    @Produces("application/json;charset=UTF-8")
    public Result delete(Category form) {
        if (form.getId() <= 0)
            return new Result(2, "缺少分类 ID", null, "");

        String removedIcon = null;
        Result result;
        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                Category entity = em.find(Category.class, form.getId());
                if (entity == null)
                    return new Result(4, "分类不存在，请刷新后重试", null, "");

                Long used = em.createNamedQuery("Exhibit.countByCategory", Long.class)
                        .setParameter("categoryId", entity.getId()).getSingleResult();
                if (used != null && used > 0)
                    return new Result(5, "请先处理该分类下的展品", null, "");

                removedIcon = entity.getIcon();
                em.remove(em.merge(entity));
                em.getTransaction().commit();

                result = new Result(0, "分类已删除", null, "");
            } catch (Exception e) {
                return new Result(1, "删除分类失败，请稍后重试", null, "");
            } finally {
                rollback(em);
            }
        }
        // 事务提交成功后再删磁盘文件, 失败不回滚已删除的记录
        UploadAPI.deleteUploadFile(removedIcon);
        return result;
    }

    /** 回滚活动事务, 让下一次调用能正常开始; 事务已提交时不生效 */
    static void rollback(EntityManager em) {
        try {
            if (em.getTransaction().isActive())
                em.getTransaction().rollback();
        } catch (Exception ignored) {
            // 回滚失败不影响把错误信息返回给页面
        }
    }

    /** 只读查询结束后关闭当前事务, 不把空事务一直挂在共享的 EntityManager 上 */
    static void finishRead(EntityManager em) {
        rollback(em);
    }

    static String trim(String value) {
        return value == null ? "" : value.trim();
    }
}
