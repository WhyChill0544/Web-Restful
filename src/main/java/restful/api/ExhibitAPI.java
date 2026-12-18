package restful.api;

import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import restful.bean.Result;
import restful.database.DbLock;
import restful.database.EM;
import restful.entity.Category;
import restful.entity.Exhibit;

import jakarta.persistence.EntityManager;
import java.util.List;

/**
 * 展品的按类查询与增删改.
 * 所属分类由入口带入的 categoryId 决定, 服务端一律校验归属.
 */
@Path("/exhibit")
public class ExhibitAPI {

    /** 与 T_Exhibit 的列长度一致, 在保存前拦截超长输入 */
    private static final int CODE_MAX = 20;
    private static final int NAME_MAX = 80;

    @POST
    @Path("/list")
    @Consumes("application/json;charset=UTF-8")
    @Produces("application/json;charset=UTF-8")
    public Result list(Exhibit form) {
        if (form.getCategoryId() == null || form.getCategoryId() <= 0)
            return new Result(2, "缺少分类 ID", null, "");

        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                if (em.find(Category.class, form.getCategoryId()) == null)
                    return new Result(4, "分类不存在，请刷新后重试", null, "");

                List<Exhibit> result = em.createNamedQuery("Exhibit.findByCategory", Exhibit.class)
                        .setParameter("categoryId", form.getCategoryId())
                        .getResultList();
                return new Result(0, "查询成功", result, "");
            } catch (Exception e) {
                return new Result(1, "读取展品失败，请稍后重试", null, "");
            } finally {
                CategoryAPI.finishRead(em);
            }
        }
    }

    @POST
    @Path("/add")
    @Consumes("application/json;charset=UTF-8")
    @Produces("application/json;charset=UTF-8")
    public Result add(Exhibit form) {
        if (form.getCategoryId() == null || form.getCategoryId() <= 0)
            return new Result(2, "缺少分类 ID", null, "");
        String code = CategoryAPI.trim(form.getCode());
        String name = CategoryAPI.trim(form.getName());
        if (code.isEmpty())
            return new Result(2, "展品编号不能为空", null, "");
        if (name.isEmpty())
            return new Result(2, "展品名称不能为空", null, "");
        if (code.length() > CODE_MAX)
            return new Result(2, "展品编号不能超过 " + CODE_MAX + " 个字符", null, "");
        if (name.length() > NAME_MAX)
            return new Result(2, "展品名称不能超过 " + NAME_MAX + " 个字符", null, "");

        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                if (em.find(Category.class, form.getCategoryId()) == null)
                    return new Result(4, "分类不存在，请刷新后重试", null, "");

                List<Exhibit> same = em.createNamedQuery("Exhibit.findByCategoryAndCode", Exhibit.class)
                        .setParameter("categoryId", form.getCategoryId())
                        .setParameter("code", code).getResultList();
                if (!same.isEmpty())
                    return new Result(3, "本分类已有编号 " + code + " 的展品", null, "");

                Exhibit entity = new Exhibit();
                entity.setCode(code);
                entity.setName(name);
                entity.setCategoryId(form.getCategoryId());
                entity.setDescription(form.getDescription());
                entity.setPhoto(null);
                entity = em.merge(entity);
                em.persist(entity);
                em.getTransaction().commit();

                return new Result(0, "展品已添加", entity, "");
            } catch (Exception e) {
                return new Result(1, "添加展品失败，请稍后重试", null, "");
            } finally {
                CategoryAPI.rollback(em);
            }
        }
    }

    @POST
    @Path("/update")
    @Consumes("application/json;charset=UTF-8")
    @Produces("application/json;charset=UTF-8")
    public Result update(Exhibit form) {
        if (form.getId() <= 0)
            return new Result(2, "缺少展品 ID", null, "");
        if (form.getCategoryId() == null)
            return new Result(2, "缺少分类 ID", null, "");
        if (form.getCategoryId() <= 0)
            return new Result(2, "分类 ID 必须为正整数", null, "");
        String code = CategoryAPI.trim(form.getCode());
        String name = CategoryAPI.trim(form.getName());
        if (code.isEmpty())
            return new Result(2, "展品编号不能为空", null, "");
        if (name.isEmpty())
            return new Result(2, "展品名称不能为空", null, "");
        if (code.length() > CODE_MAX)
            return new Result(2, "展品编号不能超过 " + CODE_MAX + " 个字符", null, "");
        if (name.length() > NAME_MAX)
            return new Result(2, "展品名称不能超过 " + NAME_MAX + " 个字符", null, "");

        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                Exhibit entity = em.find(Exhibit.class, form.getId());
                if (entity == null)
                    return new Result(4, "展品不存在，请刷新后重试", null, "");

                // 分类归属必须与展品真实归属一致, 不接受页面传入的另一个分类
                if (!form.getCategoryId().equals(entity.getCategoryId()))
                    return new Result(5, "展品不属于当前分类，请刷新后重试", null, "");

                // 归属以数据库中已有记录为准, 不接受页面传入的另一个分类
                List<Exhibit> same = em.createNamedQuery("Exhibit.findByCategoryAndCode", Exhibit.class)
                        .setParameter("categoryId", entity.getCategoryId())
                        .setParameter("code", code).getResultList();
                if (!same.isEmpty() && same.get(0).getId() != entity.getId())
                    return new Result(3, "本分类已有编号 " + code + " 的展品", null, "");

                entity.setCode(code);
                entity.setName(name);
                entity.setDescription(form.getDescription());
                em.persist(em.merge(entity));
                em.getTransaction().commit();

                return new Result(0, "展品已更新", entity, "");
            } catch (Exception e) {
                return new Result(1, "更新展品失败，请稍后重试", null, "");
            } finally {
                CategoryAPI.rollback(em);
            }
        }
    }

    @POST
    @Path("/delete")
    @Consumes("application/json;charset=UTF-8")
    @Produces("application/json;charset=UTF-8")
    public Result delete(Exhibit form) {
        if (form.getId() <= 0)
            return new Result(2, "缺少展品 ID", null, "");
        if (form.getCategoryId() == null)
            return new Result(2, "缺少分类 ID", null, "");
        if (form.getCategoryId() <= 0)
            return new Result(2, "分类 ID 必须为正整数", null, "");

        String removedPhoto = null;
        Result result;
        synchronized (DbLock.LOCK) {
            EntityManager em = EM.getEntityManager();
            try {
                Exhibit entity = em.find(Exhibit.class, form.getId());
                if (entity == null)
                    return new Result(4, "展品不存在，请刷新后重试", null, "");

                if (!form.getCategoryId().equals(entity.getCategoryId()))
                    return new Result(5, "展品不属于当前分类，请刷新后重试", null, "");

                removedPhoto = entity.getPhoto();
                em.remove(em.merge(entity));
                em.getTransaction().commit();

                result = new Result(0, "展品已删除", null, "");
            } catch (Exception e) {
                return new Result(1, "删除展品失败，请稍后重试", null, "");
            } finally {
                CategoryAPI.rollback(em);
            }
        }
        // 事务提交成功后再删磁盘文件, 失败不回滚已删除的记录
        UploadAPI.deleteUploadFile(removedPhoto);
        return result;
    }
}
