# 刻与铸｜商朝文物展

《Web服务与RESTful技术》小组大作业。新组员按下面四步运行项目。

准备好 IntelliJ IDEA、JDK 21、SQL Server、SSMS 和 Tomcat 10。使用 GitHub 协作时还需要 Git。

<a id="clone"></a>

## 1. 在 IDEA 打开项目

**收到 ZIP 的组员**先完整解压，再用 IDEA 打开包含 `pom.xml` 的文件夹，跳过克隆步骤。要参与 GitHub 提交，请使用下方的克隆方式。

在 IDEA 首页点「克隆仓库」，粘贴下面的 URL，选择空目录，点「克隆」。如果提示登录 GitHub，按提示授权即可。仓库已公开，克隆无需先接受邀请；要推送代码仍需被邀请为协作者。

```text
https://github.com/WhyChill0544/Web-Restful.git
```

打开项目，在「文件 → 项目结构 → 项目」里选 JDK 21，等待 Maven 同步完成。

<a id="db"></a>

## 2. 用 SSMS 创建数据库

SQL Server 负责存数据，SSMS 是管理数据库的工具。只安装 SSMS 的同学还需要安装 SQL Server 数据库引擎。

1. 打开 **SQL Server Management Studio（SSMS）**。如果没弹出连接窗口，在左侧「对象资源管理器」点「连接 → 数据库引擎」。
2. 填写自己的服务器名称。本机默认实例可以填 `localhost`，如果装的是名为 `SQLEXPRESS` 的实例，就填 `localhost\SQLEXPRESS`。
3. 选择「Windows 身份验证」，或选择「SQL Server 身份验证」并输入自己的数据库账号和密码，点「连接」。
4. 在左侧展开「数据库」。已有 `restful` 就直接用。没有的话，右键「数据库 → 新建数据库」，名称填 `restful`，点「确定」。

<a id="sql"></a>

## 3. 建表、导入展品并检查连接

**第一次运行要按顺序执行两个脚本。** 在 SSMS 中按 `Ctrl + O` 打开项目 `db` 文件夹里的脚本，不要选中部分文字，按 `F5` 执行整个文件。

| 顺序 | 打开的文件 | 执行后检查 |
| --- | --- | --- |
| 1 | [exhibition.sql](db/exhibition.sql) | 刷新「数据库 → restful → 表」，能看到 `dbo.T_Category` 分类表和 `dbo.T_Exhibit` 展品表 |
| 2 | [demo.sql](db/demo.sql) | 查看下方「结果」。新库应有青铜器 9 件、玉器 8 件、甲骨 6 件、白陶 4 件、兵器 7 件、酒器 8 件，共 **42 件** |

[图片](src/main/webapp/images/)已经放在项目里，不用另下。[查看素材来源](src/main/webapp/images/credits.md)。之前建过表的组员可以直接重跑 `db/demo.sql` 补齐缺少的展品。网页上自己上传的图片保存在本机，不会随 Git 同步。

**让 IDEA 连上同一个数据库**

1. 在 `src/main/resources/META-INF/` 下复制 [persistence.xml.example](src/main/resources/META-INF/persistence.xml.example)，把副本改名为 `persistence.xml`，保留原文件。
2. 在副本中填写自己的 SQL Server 登录名和密码，核对地址、端口和库名。项目默认连接 `127.0.0.1:1433`，库名是 `restful`。即使 SSMS 用 Windows 身份验证登录，项目当前配置仍需要可用的 SQL Server 账号。
3. 在 IDEA 里运行 [DatabaseCheck.java](src/test/java/restful/DatabaseCheck.java) 的 `main` 方法。控制台出现 **`DB_OK:restful`** 表示连接成功。

配置完成后可以关闭 SSMS，保持 SQL Server 服务运行即可。

<a id="run"></a>

## 4. 选择自己的 Tomcat 并运行

打开项目后，IDEA 顶部显示的 **Tomcat-Template** 是共享运行模板。按下面的步骤配置一次即可。

1. 在「服务器」页打开 **「应用程序服务器」下拉框，选择自己电脑上的 Tomcat**，例如 `Tomcat 10.0.27`。没找到自己的版本时，点「配置 → ＋ → Tomcat 服务器」，选择本机 Tomcat 安装目录。
2. 点「确定」，再点顶部的 ▶ 运行。
3. 打开首页 **`http://127.0.0.1:8080/restful/jsp/index.jsp`**，看到「刻与铸」封面就成功了。

如果只想确认部署是否成功，也可以先访问 [hello 接口](http://127.0.0.1:8080/restful/api/my/hello)，看到 **`hello, world!`**。

<details>
<summary>找不到 Tomcat 或启动后出现 404？</summary>

- 找不到部署工件时，先重新加载 Maven，再检查「部署」里的 `restful:war exploded` 和应用上下文 `/restful`。默认端口为 `8080`。
- 打开 `/restful/` 显示目录列表属于正常现象，首页地址是 `/restful/jsp/index.jsp`。
- IDEA 没有 Tomcat 集成时，在项目根目录运行 `.\mvnw.cmd clean package`。将 `target\restful-1.0-SNAPSHOT.war` 复制到已停止的 Tomcat 的 `webapps` 目录，副本改名为 `restful.war`，再启动 Tomcat。WAR 可能含密码，请勿分享。
- 页面能打开但分类是空的，多半是还没执行第 3 步的 SQL 脚本。
- 在命令行运行 `.\mvnw.cmd` 前，先把 `JAVA_HOME` 指向 JDK 21，例如 `$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"`，否则可能报找不到 Java。IDEA 内运行不受影响。
- 左侧分类入口优先显示该分类第一张展品照片，没有照片时显示分类管理里的图标。
- 分类图标和展品图片上传后保存在当前用户目录下的 `Web-restful-data` 文件夹，由 `/restful/api/image/...` 读取；支持 JPG、PNG、GIF，单个文件不超过 5 MB。

</details>

<a id="work"></a>

## 日常提交

| 步骤 | 操作 |
| --- | --- |
| 拉取更新 | 切到 `main`，按 `Ctrl + T` |
| 开始任务 | 点分支名 →「新建分支」，例如 `feature/category`。继续旧任务就切回原分支 |
| 本地提交 | 按 `Ctrl + K`，只勾选任务文件，跳过 `Tomcat-Template.run.xml`，写说明，点「提交」 |
| 推送到 GitHub | 按 `Ctrl + Shift + K`，确认目标是自己的任务分支，点「推送」 |
| 申请合并 | [创建 PR](https://github.com/WhyChill0544/Web-Restful/compare)，`base` 选 `main`，`compare` 选自己的分支，写明改动和测试结果，发给其他组员检查 |

<a id="sync"></a>

**同步其他组员的代码**

先提交手头改动，切到 `main` 按 `Ctrl + T`。再切回自己的分支，点分支菜单中的 `main` →「将 main 合并到当前分支」。

<details>
<summary>可选：用 sqlcmd 代替 SSMS 执行脚本</summary>

已在 SSMS 中执行过脚本的同学可以跳过。先建好 `restful` 数据库，在项目根目录运行下面的命令。将服务器地址、端口和登录名换成自己的，按提示输入密码。保留 `-f 65001` 以便按 UTF-8 读取中文。

```text
sqlcmd -S 127.0.0.1,1433 -U 你的登录名 -C -f 65001 -b -i db\exhibition.sql
sqlcmd -S 127.0.0.1,1433 -U 你的登录名 -C -f 65001 -b -i db\demo.sql
```

</details>
