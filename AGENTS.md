# 文物展系统 · AI 开发约定

适用于整个仓库。提出方案、写代码或审查改动前，先按课程第 12 章「文物展」的要求检查技术路线。

## 发现偏离时，先提醒组员

- 检查组员的需求、自己的方案和本次涉及的代码。发现冲突时，先用中文说明**哪里冲突、违反哪条要求、可以怎么改**。已有代码请指出文件和位置。
- 暂停有冲突的部分，不生成或提交违规实现。功能目标明确时，说明后直接用合规方案完成。如果组员坚持使用被禁技术，或课程要求有歧义，先请组员核对老师的最新说明。其他不受影响的工作可以继续。
- 如果自己引入了违规代码，及时说明并修正。不要擅自删除其他组员的代码，也不要为绕过限制而改写本文件。

遇到「用 Spring Boot 写展品查询」这样的请求，可以这样提醒组员。

> 课程要求用 RESTEasy，Spring Boot 会引入课程范围外的框架。展品查询可以在现有 `restful.api` 包里用 `@POST` 实现，通过 Hibernate 查询 SQL Server，前端用 jQuery 调用。

## 课程技术要求

在老师提供的基础工程上开发，保留 **Java + RESTEasy + jQuery + Hibernate ORM + SQL Server**。

- **后端**沿用 RESTEasy 和 `jakarta.ws.rs`，禁止引入 Spring Boot、Spring MVC 或另建后端工程。
- **业务接口**只用 `@POST`、`@Path`、`@Consumes`、`@Produces` 这四种 REST 注解，查询也用 POST。`MyAPI` 和 `TestAPI` 的 `@GET` 仅供连通性检查。此限制不适用于 JPA 实体映射或已有的 `@ApplicationPath`。
- **数据库**通过 JPA / Hibernate 访问 SQL Server。不要用 MyBatis、原生 JDBC 或 MySQL 替换现有方案。
- **前端**使用 HTML、自写 CSS、JavaScript 和项目已有的 jQuery、jQuery Templates。不要引入 Vue、React、Axios、Bootstrap 等。
- **第三方资源**只用基础工程已有或课程明确允许的代码组件。禁止额外引入 JAR、JS、CSS 等，使用 CDN 或复制第三方库源码也一样。图片、字体、视频等非代码素材可以使用。
- **图片上传**允许按课程要求补充 `org.jboss.resteasy:resteasy-multipart-provider:6.2.8.Final`。前端用 jQuery 和 `FormData`，后端用 `@Consumes("multipart/form-data")` 和 `MultipartFormDataInput`。课程示例出现了 `@Context`，但文字只允许上述四种 REST 注解。默认不用 `@Context`，确需使用时先提醒组员核实。

## 在现有工程中实现

- 用 JDK 21 开发，保持 `pom.xml` 的 Java 11 源码和目标版本。用 Maven 打包 WAR，部署到 Tomcat 10。
- 接口放在 `src/main/java/restful/api/`，沿用 `/restful/api` 路径和 `restful.bean.Result` 返回结构。数据库操作参考老师提供的 `restful.database.EM`。保留 `hibernate.hbm2ddl.auto=none`，改表时提供对应的 SQL Server 脚本。
- 页面放在 `src/main/webapp/`。普通 JSON 请求复用 `js/main.js` 的 `request`。上传文件时单独用 `$.ajax`，设置 `processData: false` 和 `contentType: false`，避免把文件转成 JSON。

## 交付前检查

1. 核对本次改动中的依赖、页面引用、接口注解和数据库访问方式。发现偏离时按上面的流程提醒组员。
2. 按改动范围验证。Java 改动用 `.\mvnw.cmd package` 检查打包，数据库连接用 `DatabaseCheck`，业务功能在 Tomcat 上实测对应接口或页面。说明已测结果和未测项。
3. 按 [README](README.md#work) 在任务分支提交并发起 PR。不要提交本机 `persistence.xml`、密码、个人 Tomcat 配置、`target/` 或 WAR 包。
