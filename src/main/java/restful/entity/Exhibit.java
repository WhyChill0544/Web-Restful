package restful.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.NamedQueries;
import jakarta.persistence.NamedQuery;
import jakarta.persistence.Table;

/**
 * 文物展品. 对应 T_Exhibit 表, 主键 id 由 IdEntity 统一定义.
 */
@Entity
@Table(name = "T_Exhibit")
@NamedQueries({
        @NamedQuery(name = "Exhibit.findByCategory",
                query = "select e from Exhibit e where e.categoryId = :categoryId order by e.code"),
        @NamedQuery(name = "Exhibit.navPhotos",
                query = "select e.categoryId, e.photo from Exhibit e order by e.categoryId, e.code"),
        @NamedQuery(name = "Exhibit.findById",
                query = "select e from Exhibit e where e.id = :id"),
        @NamedQuery(name = "Exhibit.countByCategory",
                query = "select count(e) from Exhibit e where e.categoryId = :categoryId"),
        @NamedQuery(name = "Exhibit.findByCategoryAndCode",
                query = "select e from Exhibit e where e.categoryId = :categoryId and e.code = :code")
})
public class Exhibit extends IdEntity {

    private String code;

    private String name;

    /** 所属分类的真实 id, 由入口自动带入, 不由用户选择 */
    private Long categoryId;

    /** 图片存储键; 为空时前端显示占位展台 */
    private String photo;

    private String description;

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public String getPhoto() {
        return photo;
    }

    public void setPhoto(String photo) {
        this.photo = photo;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
