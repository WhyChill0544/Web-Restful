# 文物展系统

## 新组员先做这三步

接受 GitHub 邀请后，用受邀账号打开[仓库首页](https://github.com/WhyChill0544/Web-Restful)。能看到项目文件，就可以开始了。

1. [用 IDEA 克隆项目](#clone)，确认分支是 `main`，等 Maven 下载完依赖。
2. [连接本机数据库](#db)，运行数据库检查，确认控制台出现 **`DB_OK:restful`**。
3. [启动 Tomcat](#run)，打开示例接口，确认浏览器显示 **`hello, world!`**。

两项检查都通过后，和其他组员商量好分工，就可以开始[日常开发与提交](#work)。

## 开发环境

《Web 服务与 RESTful 技术》课程大作业，使用 Java、RESTEasy、Hibernate ORM、SQL Server 和 jQuery。当前为基础工程，尚无展览首页。

Windows 下准备好 Git、IntelliJ IDEA、JDK 21、SQL Server、SSMS 和 Tomcat。新安装推荐 [Tomcat 10.1.x](https://tomcat.apache.org/download-10.cgi)。项目自带 Maven Wrapper。

<a id="clone"></a>

## 用 IDEA 克隆项目

在欢迎页点 **克隆仓库（Clone Repository）**，选 URL，粘贴仓库地址，选择空目录后点 **Clone**。

```text
https://github.com/WhyChill0544/Web-Restful.git
```

打开含 `pom.xml` 的项目根目录，在 `File → Project Structure → Project → SDK` 选择 JDK 21。每台电脑只需克隆一次，以后直接打开这个项目。

<a id="db"></a>

## 连接本机数据库

1. 在 SSMS 里连接本机 SQL Server，右键「数据库」→「新建数据库」，命名为 `restful`。已有这个库可跳过。
2. 在 `src/main/resources/META-INF/` 下复制 [persistence.xml.example](src/main/resources/META-INF/persistence.xml.example)，把副本命名为 `persistence.xml`。
3. **只改副本**。在 `jakarta.persistence.jdbc.url` 中核对地址、端口和库名（默认 `127.0.0.1:1433`、`restful`），在 `jakarta.persistence.jdbc.user` 和 `jakarta.persistence.jdbc.password` 填自己的 SQL Server 登录名和密码。副本已被 Git 忽略，每个人的密码可以不同。
4. 打开 [DatabaseCheck.java](src/test/java/restful/DatabaseCheck.java)，点 `main` 旁的绿色三角 → **Run**。这条只读查询会显示实际连接的库名，空库也能验证。

<details>
<summary>已有旧配置、数据库连不上或缺表</summary>

- 已有 `persistence.xml` 时，保留本机连接信息，对照模板补齐 `<provider>`。密码中的 `&` 和 `<` 分别写成 `&amp;` 和 `&lt;`。
- 连接超时先检查 SQL Server 服务、TCP/IP 和端口。用 SSMS 连接 `tcp:127.0.0.1,1433`，端口按实际情况改。登录失败时核对 SQL 身份验证、账号和库权限。
- 项目使用 `hibernate.hbm2ddl.auto=none`。后续小组提供建表脚本后，各自在本机执行。拉取代码不会同步数据库。

</details>

<a id="run"></a>

## 启动 Tomcat

第一次运行时，在 IDEA 打开「运行 → 编辑配置」。已有个人配置 `Web-Restful Tomcat` 的组员直接从第 2 步开始。

1. 选中 [Tomcat-Template](.run/Tomcat-Template.run.xml)，点「复制配置」。将副本命名为 `Web-Restful Tomcat`，取消勾选副本右上角的「存储为项目文件」，保留原模板。
2. 在副本的「服务器」页，展开 **「应用程序服务器」下拉框，选择自己电脑上的 Tomcat**（例如 `Tomcat 10.0.27`）。无需改名。列表里没有自己的 Tomcat 时，再点「配置 → + → Tomcat 服务器」，选择包含 `bin` 和 `conf` 的安装目录。
3. 点「确定」，在顶部选择 `Web-Restful Tomcat`，点绿色 ▶ 运行。部署完成后打开 [hello 接口](http://127.0.0.1:8080/restful/api/my/hello)。其他示例见 [HTTP_Test.http](test/HTTP_Test.http)。

如果 IDEA 询问是否将个人配置 `Web-Restful Tomcat.run.xml` 添加到 Git，点「取消」。这不会撤销你的服务器选择。

<details>
<summary>下拉菜单里没有共享配置，或提示找不到部署工件</summary>

- 刚拉取代码时，确认项目根目录有 `.run/Tomcat-Template.run.xml`，重新打开项目。使用原生 Tomcat 集成需要 IDEA 的应用程序服务器和 Tomcat 插件支持。
- 工件缺失时，在 Maven 面板重新加载项目。到「运行 → 编辑配置 → Web-Restful Tomcat → 部署」核对工件 `restful:war exploded` 和上下文 `/restful`。HTTP 端口为 `8080`，同一时间只启动一个项目副本。
- JDK 21 下已用 Tomcat 10.1.63 和 10.0.27 分别验证部署及三个示例请求。

</details>

<details>
<summary>IDEA 里找不到 Tomcat Server？用 PowerShell 手动部署</summary>

在项目根目录打开 PowerShell，把 JDK 和 Tomcat 路径换成本机实际路径。

```powershell
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
.\mvnw.cmd clean package
```

看到 `BUILD SUCCESS` 后，将 `target\restful-1.0-SNAPSHOT.war` 复制到已停止的项目专用 Tomcat 的 `webapps` 目录，副本命名为 `restful.war`。在同一终端启动服务，再访问上面的 hello 接口。

```powershell
& 'D:\apache-tomcat-10.1.63\bin\catalina.bat' run
```

按 `Ctrl+C` 停止。代码或配置变更后重新打包、替换并启动。WAR 可能含数据库密码，请勿分享。

</details>

<details>
<summary>Git、Maven 或 Tomcat 启动异常</summary>

- 找不到 Git 时，在 `Settings → Version Control → Git` 点 **Test**，核对安装路径。
- Maven 未识别时，右键 `pom.xml` → **Add as Maven Project**。下载失败时检查网络、离线模式和 `settings.xml` 代理，再点 **Reload All Maven Projects**。
- 404 时核对完整接口地址和 `/restful` 部署路径。8080 被占用时检查是否重复启动，改过端口也要同步改访问地址。

</details>

<a id="work"></a>

## 日常开发与提交

每位组员都在自己的任务分支开发，通过 PR 把代码合入 `main`。下面以分类管理为例。

| 步骤 | IDEA 操作（Windows 默认快捷键） |
| --- | --- |
| 更新公共代码 | 点分支名 → `main → Checkout`，按 `Ctrl+T` 更新 |
| 开始新任务 | 点分支名 → **New Branch**，创建并切换到 `feature/category`。继续旧任务时直接切回原分支 |
| 提交到本机 | 测试后按 `Ctrl+K`，检查差异，勾选本次文件和新增文件，填写说明，点 **Commit** |
| 推送到 GitHub | 按 `Ctrl+Shift+K`，核对目标是 `origin/feature/category`，点 **Push** |

<a id="submit"></a>

### 在 GitHub 申请合并

打开 [New pull request](https://github.com/WhyChill0544/Web-Restful/compare)，选 `base: main` 和 `compare: feature/category`。核对改动，填写标题、完成内容和测试结果，点 **Create pull request**，把链接发到群里，请其他组员帮忙检查。

<a id="sync"></a>

### 同步已合并的代码

`Ctrl+T` 只更新当前分支。先在自己的分支提交手头改动，再按表格第一行更新 `main`。需要把新代码带回任务分支时，切回 `feature/category`，在分支菜单选本地 `main` → **Merge 'main' into 'feature/category'**。

[小组分工、PR 审核与冲突处理 →](协作说明.md)

## 项目目录

```text
src/main/java/restful/       REST 接口、应用配置和数据库工具
src/main/resources/META-INF/ 数据库配置模板
src/main/webapp/             页面、脚本和静态资源
src/test/java/restful/       数据库连接检查
test/                        IDEA HTTP 请求示例
```
