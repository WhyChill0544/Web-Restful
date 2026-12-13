# 文物展系统 · 小组开发指南

《Web 服务与 RESTful 技术》课程大作业。当前是基础工程，先把开发环境和小组协作跑通。**暂时没有展览首页**，请用下方示例接口验收。

| 我现在要做什么 | 从哪里开始 |
| --- | --- |
| 第一次拿项目 | [接受邀请并克隆](#clone) → [运行项目](#run) → [验证数据库](#db) |
| 已有项目，准备接新任务 | [更新 main 并建分支](#work) |
| 代码写好了，交给组长 | [Commit、Push、提 PR](#submit) |
| 队友合并了代码，我要同步 | [拉取更新](#sync) |
| 遇到冲突、推送失败或不知道谁来合并 | [协作说明](协作说明.md) |

以下按 Windows 和 IDEA 默认快捷键说明。快捷键不一致时，按两次 Shift 搜索对应英文操作名。

<a id="clone"></a>
## 1. 第一次在 IDEA 克隆项目

1. 把自己的 **GitHub 用户名** 发给组长，接受私有仓库邀请。用受邀账号打开 [仓库首页](https://github.com/WhyChill0544/Web-Restful)，能看到文件再继续。
2. 安装 Git、IntelliJ IDEA 和 JDK 21。IDEA 的 `Settings → Version Control → Git → Test` 应能显示 Git 版本。
3. 在 IDEA 欢迎页点 **Clone Repository**（部分版本叫 **Get from VCS**）。已经打开其他项目时可用 `File → New → Project from Version Control`。选择 **URL**，粘贴下方地址，在 Directory 选一个新目录，例如 `D:\Projects\Web-Restful`，点 **Clone**。需要授权时用受邀账号登录。

   ```text
   https://github.com/WhyChill0544/Web-Restful.git
   ```

4. 打开项目，确认根目录有 `pom.xml` 和 `mvnw.cmd`，分支显示 `main`。在 `File → Project Structure → Project → SDK` 选 JDK 21。
5. 等待 Maven 同步完成。如果没识别 Maven，右键 `pom.xml` → **Add as Maven Project**。依赖标红时先确认能联网，关闭 Maven 离线模式，在 Maven 面板点 **Reload All Maven Projects**。

**每台电脑只需克隆一次。** 后续直接打开这个目录。下载 ZIP 没有 Git 分支信息，无法按下面的流程更新和推送。

<a id="run"></a>
## 2. 启动 Tomcat，验证接口

先准备课程用的 Tomcat 10.0.27。下面两种方式选一种即可。示例接口不读数据库，可以先验证部署。

### 方式 A · 在 IDEA 里启动

1. 打开 `Run → Edit Configurations → + → Tomcat Server → Local`。找不到 Tomcat Server 时直接用方式 B。
2. 在 **Server** 页点 **Configure**，选择含 `bin`、`conf` 的 Tomcat 根目录。JRE 选 21，HTTP 端口用 `8080`。
3. 在 **Deployment** 页点 `+ → Artifact`，选本项目的 `restful:war exploded`，把 **Application context** 改成 `/restful`。
4. 点 **OK**，选中刚建的配置并点绿色运行按钮。每个人都要在本机配置一次。

### 方式 B · 没有 Tomcat 集成时手动部署

在 IDEA 底部 Terminal 选择 PowerShell，确认当前目录有 `pom.xml`。把第一行换成自己 JDK 21 的安装目录。项目自带 Maven Wrapper，无需另装 Maven。

```powershell
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
.\mvnw.cmd clean package
```

看到 `BUILD SUCCESS` 后，在一份**已停止、专供本项目使用**的 Tomcat 中，把生成的 `target\restful-1.0-SNAPSHOT.war` 复制到 `webapps`，将副本命名为 `restful.war`。在同一终端运行下面的命令，路径按实际位置改。

```powershell
& 'D:\tomcat-10.0.27\bin\catalina.bat' run
```

保持终端打开，按 `Ctrl+C` 停止。修改代码或数据库配置后，停止服务、重新打包并替换本项目的 WAR 再启动。WAR 可能包含本机数据库密码，不要上传或发到群里。

### 两种方式都这样验收

打开 [hello 接口](http://127.0.0.1:8080/restful/api/my/hello)，看到 **`hello, world!`** 即表示 Tomcat 和 RESTEasy 路由可用。也可打开 [HTTP_Test.http](test/HTTP_Test.http)，在 IDEA 中点请求旁的运行按钮。没有按钮就用浏览器访问文件中的网址。

- 返回 404 时，核对 `/restful`、部署的 Artifact 或 WAR 文件名。只打开 `/restful/` 可能没有页面。
- 8080 被占用时，检查是否启动了两个 Tomcat。改过 HTTP 端口要同步改访问地址。
- 下载依赖报 `Connection refused` 时，看报错中的主机和端口。若指向已停用的本机代理，检查自己的 Maven `settings.xml`。

<a id="db"></a>
## 3. 配置并验证自己的 SQL Server

1. 在 SSMS 中连接自己的 SQL Server。右键「数据库」→「新建数据库」，库名填 `restful`。已有同名课程库时直接使用，别删除重建。
2. 在 IDEA 的 `src/main/resources/META-INF/` 下，选中 [persistence.xml.example](src/main/resources/META-INF/persistence.xml.example)，按 `Ctrl+C`、`Ctrl+V`，在同目录把副本命名为 **`persistence.xml`**。保留原模板。已有本地配置时只对照模板补齐 `<provider>` 一行，保留自己的连接信息。
3. 只编辑本机的 `persistence.xml`，按下表修改。这个文件已被 Git 忽略。**不要把密码填进 .example 模板。**

   | 属性 | 填什么 |
   | --- | --- |
   | `jakarta.persistence.jdbc.url` | 核对地址、TCP 端口和库名。模板为本机 `127.0.0.1:1433`、`databaseName=restful` |
   | `jakarta.persistence.jdbc.user` | 自己有权访问该库的 SQL Server 登录名 |
   | `jakarta.persistence.jdbc.password` | 对应密码。XML 中的 `&` 要写成 `&amp;`，`<` 写成 `&lt;` |

4. 打开 [DatabaseCheck.java](src/test/java/restful/DatabaseCheck.java)，点 `main` 旁的绿色三角 → **Run**。在控制台找到 **`DB_OK:restful`**，表示 Java 已执行只读查询并连到目标库。若显示别的库名，检查 URL。老师提供的 `EM.java` 保持原样，它的 `main` 仅检查对象是否打开。

连接超时先检查 SQL Server 服务和 TCP/IP 是否启用，再核对实例实际端口。可以先用 SSMS 以 `tcp:127.0.0.1,1433` 和同一 SQL 登录名连接测试，替换为你的端口。登录失败时核对身份验证方式、密码和库权限。

每个人都用自己的数据库密码，无需和组长一致。正常拉取代码不会覆盖你的 `persistence.xml`。如果模板以后有变化，只同步新增配置，保留本机账号和密码。

项目使用 `hibernate.hbm2ddl.auto=none`，数据库表由小组通过 SQL 脚本维护。目前的连通性测试不需要任何表。后续有业务建表脚本时，每位组员都要在自己的开发库执行，拉取代码不会同步数据库。

<a id="work"></a>
## 4. 每次接新任务，先拉取再建分支

以开发分类管理为例。分支名换成自己的任务名。

1. 先看 **Commit** 面板是否有没交的改动。有的话先在原任务分支提交或暂存到 Shelf，再切分支。
2. 点 IDEA 的当前分支名 → `Local Branches → main → Checkout`。已在 `main` 就跳过。
3. 按 **Ctrl+T**（Update Project）拉取最新公共代码，等更新结束。
4. 再点分支名 → **New Branch** → 输入 `feature/category` → 创建并切换。看到当前分支显示 **`feature/category`** 再开始改代码。

同一个任务第二天继续做，直接切回已有分支即可。不要在 `main` 上开发，也不要几个人共用一条任务分支。

<a id="submit"></a>
## 5. 写完后，在 IDEA 提交和推送，再到 GitHub 提 PR

| 操作 | 具体怎么点 | 做完后谁能看到 |
| --- | --- | --- |
| **Commit** 本地提交 | 先运行验证。按 **Ctrl+K**，逐个看差异，只勾选本次任务的文件。新文件要在 Unversioned Files 中选中并加入 Git。写清改动，例如「完成分类列表查询」，点 **Commit** | 仅本机 |
| **Push** 推送 | 按 **Ctrl+Shift+K**，核对 `feature/category → origin/feature/category`，确认无误再点 **Push**。如果目标是 `main`，取消并检查分支 | 队友可以在 GitHub 的任务分支看到 |
| **Pull Request** 申请合并 | 到 [Pull requests](https://github.com/WhyChill0544/Web-Restful/pulls) → **New pull request**。左侧 `base: main`，右侧 `compare: feature/category`。检查差异，填标题、改了什么、怎么测的，点 **Create pull request**，把链接发给组长 | 组长可以审查，代码还没进入 main |
| **Merge** 合并 | 组长在 GitHub 看 **Files changed** 和验证结果，通过后合并。需要返工时在原分支继续 Commit、Push，同一条 PR 会更新 | 合并后大家都能从 main 拉到 |

第一次提交若提示设置 Git 身份，填自己的姓名和 GitHub 已验证邮箱或 GitHub 提供的隐私邮箱。提交前排除本机密码、`target/`、个人 IDEA 配置和无关文件，不要直接全选。

<a id="sync"></a>
## 6. 队友的 PR 合并后，怎么拿到代码

- **只想看最新公共版本**：保存好自己分支的工作，切到 `main`，按 **Ctrl+T**。
- **在自己的分支还要继续写，需要队友的新代码**：先在自己分支 Commit，按上一条更新 `main`。再切回自己的分支（例如 `feature/home`），点分支菜单中的本地 `main` → **Merge 'main' into 'feature/home'**。验证后再 Push 自己的分支。

**Ctrl+T 更新的是当前分支。** 在 `feature/home` 上直接更新，拿不到只合进 `main` 的代码。

第一次参加协作可以按 [小组演练和冲突处理](协作说明.md) 走一遍。菜单名称有差异时可查阅 JetBrains 的 [克隆项目](https://www.jetbrains.com/help/idea/set-up-a-git-repository.html)、[提交与推送](https://www.jetbrains.com/help/idea/commit-and-push-changes.html)、[同步更新](https://www.jetbrains.com/help/idea/sync-with-a-remote-repository.html) 和 GitHub 的 [创建 PR](https://docs.github.com/zh/pull-requests/how-tos/create-pull-requests/creating-a-pull-request)。
