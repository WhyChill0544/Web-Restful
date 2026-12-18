package restful.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.NamedQueries;
import jakarta.persistence.NamedQuery;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

/**
 * 文物分类. 对应 T_Category 表, 主键 id 由 IdEntity 统一定义.
 */
@Entity
@Table(name = "T_Category")
@NamedQueries({
        @NamedQuery(name = "Category.findAll",
                query = "select c from Category c order by c.code"),
        @NamedQuery(name = "Category.findByCode",
                query = "select c from Category c where c.code = :code"),
        @NamedQuery(name = "Category.countAll",
                query = "select count(c) from Category c")
})
@Getter
@Setter
public class Category extends IdEntity {

    private String code;

    private String title;

    /** 图标存储键; 为空时前端使用随项目发布的默认图标 */
    private String icon;
}
