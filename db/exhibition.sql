/* ============================================================
   刻与铸｜商朝文物展 · 建库建表脚本
   目标库：restful（SQL Server）
   执行顺序：本脚本 → db/demo.sql（可选，仅演示数据）
   说明：可重复执行。表已存在时保留原有数据，不会 DROP。
        本脚本不含账号、口令或本机路径。
   ============================================================ */

IF DB_ID(N'restful') IS NULL
    CREATE DATABASE [restful];
GO

USE restful;
GO

/* ---------- 分类表 ---------- */
IF OBJECT_ID(N'dbo.T_Category', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.T_Category
    (
        id    BIGINT       IDENTITY (1, 1) NOT NULL,
        code  NVARCHAR(20)  NOT NULL,
        title NVARCHAR(50)  NOT NULL,
        icon  NVARCHAR(255) NULL,
        CONSTRAINT PK_T_Category PRIMARY KEY CLUSTERED (id ASC),
        CONSTRAINT UQ_T_Category_code UNIQUE (code)
    );
    PRINT N'T_Category 已创建';
END
ELSE
    PRINT N'T_Category 已存在，保留原有数据';
GO

/* ---------- 展品表 ---------- */
IF OBJECT_ID(N'dbo.T_Exhibit', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.T_Exhibit
    (
        id          BIGINT        IDENTITY (1, 1) NOT NULL,
        code        NVARCHAR(20)  NOT NULL,
        name        NVARCHAR(80)  NOT NULL,
        categoryId  BIGINT        NOT NULL,
        photo       NVARCHAR(255) NULL,
        description NVARCHAR(MAX) NULL,
        CONSTRAINT PK_T_Exhibit PRIMARY KEY CLUSTERED (id ASC),
        CONSTRAINT UQ_T_Exhibit_category_code UNIQUE (categoryId, code),
        CONSTRAINT FK_T_Exhibit_T_Category FOREIGN KEY (categoryId)
            REFERENCES dbo.T_Category (id)
    );
    PRINT N'T_Exhibit 已创建';
END
ELSE
    PRINT N'T_Exhibit 已存在，保留原有数据';
GO

SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME IN (N'T_Category', N'T_Exhibit')
ORDER BY TABLE_NAME;
GO
