# 文物展系统

《Web服务与RESTful技术》课程大作业。基于课程第三章发布的基础项目包开发。

技术栈：Java + RESTEasy + jQuery + Hibernate(ORM) + SQL Server

## 一、克隆项目

仓库地址：

```
https://github.com/WhyChill0544/relic-exhibition.git
```

私有仓库，需要组长先把你加为协作者，并去邮箱点接受邀请。

**IntelliJ IDEA 操作**：首页 → `Get from VCS` → 粘贴上面的地址 → 选一个本地目录 → `Clone`。

打开后 IDEA 会自动识别为 Maven 项目并开始下载依赖，右下角弹出 reload 提示就点一下。

## 二、环境准备

| 项目 | 要求 |
| --- | --- |
| JDK | 21 |
| Maven | 用项目自带的 `mvnw`，不用单独装 |
| Tomcat | 10.0.x（本项目在 10.0.27 上验证过） |
| 数据库 | SQL Server，库名 `restful` |

IDEA 里确认 JDK：`File → Project Structure → Project` → SDK 选 21。

## 三、配置数据库

`persistence.xml` 含数据库密码，**没有放进仓库**。仓库里给的是模板 `persistence.xml.example`。

克隆后先复制一份：

```
cd src/main/resources/META-INF
copy persistence.xml.example persistence.xml
```

然后打开 `persistence.xml`，改成你本机的连接信息：

```xml
<property name="jakarta.persistence.jdbc.url"
          value="jdbc:sqlserver://127.0.0.1:1433;databaseName=restful;encrypt=true;trustServerCertificate=true;"/>
<property name="jakarta.persistence.jdbc.user" value="sa"/>
<property name="jakarta.persistence.jdbc.password" value="你的密码"/>
```

`persistence.xml` 已在 `.gitignore` 里，不会被误提交，你可以放心改。

**注意端口。** 默认是 1433，但有的人本机 SQL Server 装的时候改了端口。查实际端口的方法：

```sql
-- 用 SSMS 连上后执行
SELECT local_tcp_port FROM sys.dm_exec_connections WHERE session_id = @@SPID;
```

或者看 SQL Server 配置管理器 → `SQL Server 网络配置` → `MSSQLSERVER 的协议` → `TCP/IP` 右键属性 → `IP 地址` 标签页 → `IPAll` 的 `TCP 端口`。

如果 TCP/IP 是**已禁用**状态，要先启用并重启 SQL Server 服务，否则 1433 连不上（表现为连接超时）。

数据库不存在的话，先在 SQL Server 里建一个名为 `restful` 的空库，表由 Hibernate 自动创建（`hbm2ddl.auto=update`）。

## 四、配置 Tomcat（关键步骤）

**这一步是克隆后必须自己做的。** 运行配置存在 `.idea/workspace.xml` 里，而那个文件被 git 忽略了（个人配置不该共享），所以克隆下来没有现成的运行配置。

1. 顶部菜单 `Run → Edit Configurations`
2. 左上角 `+` → 选 `Tomcat Server` → `Local`
3. `Server` 标签页 → `Application server` 点 `Configure...` → 指定你本机 Tomcat 10 的安装目录
4. 切到 `Deployment` 标签页 → 点 `+` → `Artifact` → 选 **`restful:war exploded`**
5. 同一行的 `Application context` 填 **`/restful`**
6. `OK` 保存

配置正确的标志：运行后控制台出现 Tomcat 启动日志，没有红色报错。

## 五、验证跑通

启动 Tomcat 后，浏览器访问：

```
http://localhost:8080/restful/api/my/hello
```

返回 `hello, world!` 就说明后端通了。

再试一个：

```
http://localhost:8080/restful/api/my/school
```

返回 `My school`。

如果 404，检查 Application context 是不是 `/restful`，以及 Artifact 选的是不是 `war exploded`。

## 六、命令行编译（可选）

不想开 IDEA 时，可以在项目根目录编译验证：

```bash
set JAVA_HOME=C:\Program Files\Java\jdk-21
mvnw.cmd -o compile
```

`-o` 是离线模式，依赖已经在本地缓存过。如果报缺依赖，去掉 `-o` 联网下载。

## 七、目录结构

```
src/main/java/restful/
├── api/           REST 接口（@Path 标注的类）
├── app/           RESTApplication，@ApplicationPath("/api")
└── database/      数据库相关
src/main/resources/META-INF/
├── beans.xml      CDI 配置
└── persistence.xml  数据库连接配置
src/main/webapp/
├── WEB-INF/web.xml
├── jsp/           页面
└── js/            jQuery 与前端脚本
```

接口访问路径的拼接规则：`Tomcat 上下文路径` + `@ApplicationPath` + `@Path`（类） + `@Path`（方法）。
例如 `MyAPI` 的 `hello()`：`/restful` + `/api` + `/my` + `/hello`。

## 八、协作规范

日常提交、分支、分工、冲突处理见 [协作说明.md](协作说明.md)。

要点：不要直接改 `main`，各自开 `feature/xxx` 分支；只改自己负责的文件；不提交 `target/` 和本机数据库密码。

## 九、代码约束

- 后端接口**只能使用** `@POST`、`@Path`、`@Consumes`、`@Produces` 四个注解
- 不得引入基础项目包之外的第三方 jar/js/css
- 图片、字库、视频等与代码无关的媒体资源可以引入
