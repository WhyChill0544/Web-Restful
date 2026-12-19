# 刻与铸｜商朝文物展

《Web服务与RESTful技术》小组大作业。新组员按下面四步运行项目。

准备好 Git、IntelliJ IDEA、JDK 21、SQL Server 和 Tomcat 10。

<a id="clone"></a>

## 1. 在 IDEA 克隆项目

在 IDEA 首页点「克隆仓库」，粘贴下面的 URL，选择空目录，点「克隆」。如果提示登录 GitHub，按提示授权即可。仓库已公开，克隆无需先接受邀请；要推送代码仍需被邀请为协作者。

```text
https://github.com/WhyChill0544/Web-Restful.git
```

打开项目，在「文件 → 项目结构 → 项目」里选 JDK 21，等待 Maven 同步完成。

<a id="db"></a>

## 2. 连接自己的数据库

1. 在 SQL Server 中新建 `restful` 数据库。已有同名库可跳过。
2. 在 `src/main/resources/META-INF/` 下**复制** [persistence.xml.example](src/main/resources/META-INF/persistence.xml.example)，将副本命名为 `persistence.xml`，保留原文件。
3. 只在副本里填写自己的数据库账号和密码，核对地址和端口（默认 `127.0.0.1:1433`）。
4. 打开 [DatabaseCheck.java](src/test/java/restful/DatabaseCheck.java)，点 `main` 左侧的 ▶。看到 **`DB_OK:restful`** 就连上了。

<a id="sql"></a>

## 3. 建表并导入演示数据

**要看到完整的 6 个分类和 42 件展品，请按顺序执行下面两个脚本。** 图片已随仓库下载到 [images](src/main/webapp/images/)，无需另存。

Hibernate 不会自动建表（`hbm2ddl.auto=none`）。在 SQL Server Management Studio（SSMS）中连接自己的 SQL Server，依次打开两个脚本，分别按 F5 执行。也可以使用以下命令。

```text
sqlcmd -S 127.0.0.1,1433 -U sa -P 你的密码 -C -f 65001 -i db\exhibition.sql
sqlcmd -S 127.0.0.1,1433 -U sa -P 你的密码 -C -f 65001 -i db\demo.sql
```

| 脚本 | 作用 |
| --- | --- |
| `db/exhibition.sql` | 建 `T_Category`（分类）和 `T_Exhibit`（展品）两张表及外键 |
| `db/demo.sql` | 导入分类、展品介绍和图片路径（[素材来源](src/main/webapp/images/credits.md)） |

两个脚本都可以**重复执行**，表已存在或数据已在时不会重复插入，也不会删除已有数据。

已有旧版数据的组员拉取更新后，可重跑 `db/demo.sql` 更新原始展签。脚本会保留已编辑的介绍，并补回缺失的演示记录。通过网页自行上传的图片只保存在本机，不会随 Git 同步。

> 用 `sqlcmd` 时务必带 `-f 65001`，否则中文语句会因为编码问题被跳过而不报错。
> 用 SSMS 直接打开文件执行则不需要这个参数。

<a id="run"></a>

## 4. 选择自己的 Tomcat 并运行

刚克隆时，IDEA 顶部显示的 **Tomcat-Template** 是共享运行模板。按下面的步骤配置一次即可。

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
