# 文物展系统 · 开发约定

本文件适用于整个仓库。修改前先阅读相关代码，按需求控制变更范围，沿用现有目录结构和命名。遇到需求与技术约束冲突时，用中文说明涉及的文件、原因和可行方案，先完成不受影响的部分。

## 技术栈与运行环境

- 使用 Java、RESTEasy、JSP、jQuery、Hibernate ORM 和 SQL Server。只使用项目已有或需求明确指定的组件，不通过 CDN 或复制源码额外引入框架。
- 使用 JDK 21 开发，保留 Maven 的 Java 11 编译目标，将 WAR 部署到 Tomcat 10。环境配置见 [README](README.md)。
- 保留 `hibernate.hbm2ddl.auto=none`，表结构变更同步更新 [建库脚本](db/exhibition.sql)，演示数据维护在 [demo.sql](db/demo.sql)。

## 接口与数据访问

- 接口放在 `restful.api` 下，保留 [RESTApplication](src/main/java/restful/app/RESTApplication.java) 的现有配置。使用 `jakarta.ws.rs` 定义路径和请求方法。分类和展品的增删改查沿用 POST 和 JSON。
- 按参数来源选用 `@PathParam`、`@QueryParam`、`@FormParam` 或 RESTEasy 的 `@Form`。
- 数据访问参考 [EM](src/main/java/restful/database/EM.java) 和 [IdEntity](src/main/java/restful/entity/IdEntity.java)，使用 JPA 实体映射、命名查询、参数绑定和事务。实体类手写 getter 和 setter，保持编译过程不依赖 Lombok。
- 上传接口沿用 `resteasy-multipart-provider:6.2.8.Final`，使用 `@POST`、`@Path`、`@Consumes("multipart/form-data")`、`@Produces` 和 `MultipartFormDataInput`。需要请求对象时使用 `@Context HttpServletRequest`。

## 页面与交互

- 页面和静态资源放在 `src/main/webapp/`，沿用现有 JSP、HTML、CSS、JavaScript、jQuery 和页面模板。
- 普通 JSON 请求复用 [request()](src/main/webapp/js/main.js)，后端用 [Result](src/main/java/restful/bean/Result.java) 返回操作结果。`description` 用于反馈，`data` 用于更新页面。
- 文件上传使用 `FormData` 和 `$.ajax`，设置 `processData: false` 和 `contentType: false`。

## 验证与提交

- Java 或依赖变更后运行 `.\mvnw.cmd package`。数据库连接可用 [DatabaseCheck](src/test/java/restful/DatabaseCheck.java) 验证。页面与接口变更在 Tomcat 上实测，说明已验证的内容和未测项。
- 只提交本次变更。不要提交含凭据的 `persistence.xml`、密码、本机 Tomcat 配置、`target/` 或 WAR。
