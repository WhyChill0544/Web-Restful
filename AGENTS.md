# 文物展系统 · AI 开发约定

适用于整个仓库。动手前先看[作业要求](docs/作业要求.md)和本次相关的工程代码。按组员指定的范围做，主题、分工和素材由小组确定。

## 发现偏离，先提醒组员

用中文说明冲突点、依据和可行改法。已有代码标出文件和位置。只暂停冲突部分，目标明确时用符合课程要求的方案继续。遇到书面要求和课堂补充确实矛盾的地方，列出两者，请组员核对老师的最新说法。不要把自己的偏好当成扣分规则。

例如，组员提出用 Spring Boot 写分类查询时，提醒他第 12 章指定 RESTEasy 并限制新增组件。可以在 `restful.api` 中写资源方法，用 Hibernate 查询 SQL Server，前端通过 jQuery 刷新列表。

## 第 12 章的技术要求

- 在第三章基础工程上使用 **Java + RESTEasy + jQuery + Hibernate ORM + SQL Server**。不要用 Spring Boot、Spring MVC、MyBatis、MySQL 等替换课程方案。
- 只使用基础包已有或任务明确要求的第三方代码组件。不要额外引入 Vue、React、Axios、Bootstrap 等，也不要通过 CDN 或复制源码绕过限制。图片、字体、视频等非代码素材可用。
- 图片上传沿用 `pom.xml` 中的 `resteasy-multipart-provider:6.2.8.Final`。按第 12.1 节框架使用 `@POST`、`@Path`、`@Consumes("multipart/form-data")`、`@Produces` 和 `MultipartFormDataInput`。需要请求对象时按老师示例使用 `@Context HttpServletRequest`。外部教程只参考思路，不照搬额外注解。

## 按课堂写法开发

组员已确认前面章节讲过的技术可以按场景使用。下面列的是常用写法，**不要把上传参考资料的注解提醒扩展成整个项目的白名单**。也不要把名字以 `Param` 结尾的所有注解都当成课堂讲过的内容。

- 第 5–7 章：在 `restful.api` 下用 `jakarta.ws.rs` 定义路径、请求方法和数据格式。可以用 `@GET`、`@POST`，路径参数用 `@PathParam`，查询参数用 `@QueryParam`，普通表单用 `@FormParam` 或 RESTEasy 的 `@Form`。第 11 章的增删改查默认沿用 POST 和 JSON。
- 第 8–9、11 章：页面放在 `src/main/webapp/`，可用 JSP、HTML、CSS、JavaScript、jQuery 和已有模板。普通 JSON 调用复用 [request()](src/main/webapp/js/main.js)，后端用 [Result](src/main/java/restful/bean/Result.java) 返回结果。用 `description` 显示提示，用 `data` 更新页面。上传用 `FormData` 和 `$.ajax`，设 `processData: false`、`contentType: false`，避免把文件序列化成 JSON。
- 第 10–11 章：参考 [EM](src/main/java/restful/database/EM.java) 和 [IdEntity](src/main/java/restful/entity/IdEntity.java)，使用 JPA 实体映射、命名查询、参数绑定和事务。可用课堂中的 `@Entity`、`@Table`、`@NamedQuery`、Lombok 的 `@Getter`、`@Setter` 等。需要会话时可参考 `@Context` 和 `HttpSession`。用户管理是教学案例，不自动增加登录需求。

## 本组工程约定

- JDK 21 开发，保留 Maven 的 Java 11 编译目标，WAR 部署到 Tomcat 10。保留 `hibernate.hbm2ddl.auto=none`，改表时同步提供 SQL Server 脚本。
- 按改动范围验证。Java 或依赖变动运行 `.\mvnw.cmd package`。数据库连接用 `DatabaseCheck`，页面和接口在 Tomcat 上实测。说明已测结果和未测项。
- 按 [README](README.md#work) 使用任务分支和 PR。只提交本次工作，不提交个人 `persistence.xml`、密码、个人 Tomcat 设置、`target/` 或 WAR。
