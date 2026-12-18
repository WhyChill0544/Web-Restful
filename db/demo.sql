/* ============================================================
   刻与铸｜商朝文物展 · 演示数据（可选）
   前置：先执行 db/exhibition.sql
   说明：可重复执行，按分类编号查真实 id 后插入，不重复插入。
        不假定第一条记录的 id 永远是 1。
        展品仅收录商代（含商代晚期）器物，图片与展签见
        src/main/webapp/images/exhibits，新增素材来源见 src/main/webapp/images/credits.md。
   ============================================================ */

USE restful;
GO

/* ---------- 六个分类 ---------- */
IF NOT EXISTS (SELECT 1 FROM dbo.T_Category WHERE code = N'B')
    INSERT INTO dbo.T_Category (code, title, icon) VALUES (N'B', N'青铜器', N'builtin:bronze.svg');
IF NOT EXISTS (SELECT 1 FROM dbo.T_Category WHERE code = N'J')
    INSERT INTO dbo.T_Category (code, title, icon) VALUES (N'J', N'玉器',   N'builtin:jade.svg');
IF NOT EXISTS (SELECT 1 FROM dbo.T_Category WHERE code = N'O')
    INSERT INTO dbo.T_Category (code, title, icon) VALUES (N'O', N'甲骨',   N'builtin:oracle.svg');
IF NOT EXISTS (SELECT 1 FROM dbo.T_Category WHERE code = N'P')
    INSERT INTO dbo.T_Category (code, title, icon) VALUES (N'P', N'白陶',   N'builtin:pottery.svg');
IF NOT EXISTS (SELECT 1 FROM dbo.T_Category WHERE code = N'W')
    INSERT INTO dbo.T_Category (code, title, icon) VALUES (N'W', N'兵器', N'builtin:default.svg');
IF NOT EXISTS (SELECT 1 FROM dbo.T_Category WHERE code = N'Z')
    INSERT INTO dbo.T_Category (code, title, icon) VALUES (N'Z', N'酒器', N'builtin:default.svg');
GO

/* ---------- 二十一件展品 ---------- */
DECLARE @b BIGINT = (SELECT id FROM dbo.T_Category WHERE code = N'B');
DECLARE @j BIGINT = (SELECT id FROM dbo.T_Category WHERE code = N'J');
DECLARE @o BIGINT = (SELECT id FROM dbo.T_Category WHERE code = N'O');
DECLARE @p BIGINT = (SELECT id FROM dbo.T_Category WHERE code = N'P');

IF NOT EXISTS (SELECT 1 FROM dbo.T_Exhibit WHERE categoryId = @b AND code = N'B-001')
    INSERT INTO dbo.T_Exhibit (code, name, categoryId, photo, description)
    VALUES (N'B-001', N'“妇好”青铜鸮尊', @b, N'exhibits/b-001.jpg',
            N'这只鸮靠两只脚就能站稳吗？把视线移向背后，垂下的宽尾也接触地面。工匠把第三个支点藏进了鸟的姿态里。');

IF NOT EXISTS (SELECT 1 FROM dbo.T_Exhibit WHERE categoryId = @b AND code = N'B-002')
    INSERT INTO dbo.T_Exhibit (code, name, categoryId, photo, description)
    VALUES (N'B-002', N'四羊青铜方尊', @b, N'exhibits/b-002.jpg',
            N'沿着方尊的四角找一找羊角。羊首向外探出，身体则顺着器壁向下延伸。试着分辨羊身与器腹在哪里相接。');

IF NOT EXISTS (SELECT 1 FROM dbo.T_Exhibit WHERE categoryId = @b AND code = N'B-003')
    INSERT INTO dbo.T_Exhibit (code, name, categoryId, photo, description)
    VALUES (N'B-003', N'“后母戊”青铜方鼎', @b, N'exhibits/b-003.jpg',
            N'先看器腹四角和足端的扉棱，再看以云雷纹为地的饕餮纹。重达832.84千克的器身，靠四只柱足稳稳立住。');

IF NOT EXISTS (SELECT 1 FROM dbo.T_Exhibit WHERE categoryId = @j AND code = N'J-001')
    INSERT INTO dbo.T_Exhibit (code, name, categoryId, photo, description)
    VALUES (N'J-001', N'玉凤', @j, N'exhibits/j-001.jpg',
            N'想象把这只玉凤佩在身上，绳子应该穿过哪里？凤冠顶端和身下都留有小孔，佩系的细节也成了造型的一部分。');

IF NOT EXISTS (SELECT 1 FROM dbo.T_Exhibit WHERE categoryId = @o AND code = N'O-001')
    INSERT INTO dbo.T_Exhibit (code, name, categoryId, photo, description)
    VALUES (N'O-001', N'“侑于上甲”刻辞卜甲', @o, N'exhibits/o-001.jpg',
            N'龟腹甲背面布满钻凿与灼痕，正面刻着占卜的辞句。这一片问的是对商先公上甲的祭祀，字口还清楚可辨。');

IF NOT EXISTS (SELECT 1 FROM dbo.T_Exhibit WHERE categoryId = @p AND code = N'P-001')
    INSERT INTO dbo.T_Exhibit (code, name, categoryId, photo, description)
    VALUES (N'P-001', N'白陶刻几何纹瓿', @p, N'exhibits/p-001.jpg',
            N'先看器腹上醒目的几何纹，再靠近一些。细小的回纹填在其间，大小两层纹路让白色的器身也显得丰富。');

IF NOT EXISTS (SELECT 1 FROM dbo.T_Exhibit WHERE categoryId = @p AND code = N'P-002')
    INSERT INTO dbo.T_Exhibit (code, name, categoryId, photo, description)
    VALUES (N'P-002', N'白陶刻饕餮纹双系壶', @p, N'exhibits/p-002.jpg',
            N'壶肩左右各有一处可以穿系的圆孔。把目光向下移，能在圈足上找到与它们呼应的孔。');
GO

/* 只补齐本次新增的展品，保留已有同编号记录和上传图片。 */
INSERT INTO dbo.T_Exhibit (code, name, categoryId, photo, description)
SELECT v.code, v.name, c.id, v.photo, v.description
FROM (VALUES
    (N'B', N'B-004', N'三足青铜鼎', N'exhibits/b-004.jpg',
     N'两只立耳高出鼎口，三足托起圆腹。对照前一件方鼎，圆与方的变化也改变了足的排列。'),
    (N'J', N'J-002', N'飞鸟形玉佩', N'exhibits/j-002.jpg',
     N'沿着鸟首、双翼和尾羽的外缘慢慢看。玉料只有薄薄一片，工匠用起伏的轮廓留住了飞鸟的姿态。'),
    (N'J', N'J-003', N'玉琮', N'exhibits/j-003.jpg',
     N'从器口向下看，内孔是圆的，外壁却折出四个角。琮的方与圆，在同一块玉料中相遇。'),
    (N'J', N'J-004', N'兽面纹玉圭', N'exhibits/j-004.jpg',
     N'这件玉圭身形狭长。仔细辨认玉面上细浅的刻线，左右相对的眼睛把兽面从纹饰里显露出来。'),
    (N'O', N'O-002', N'虹刻辞牛骨', N'exhibits/o-002.jpg',
     N'这块牛肩胛骨正反两面共刻有九条卜辞，其中一条记下了庚戌日出现的虹。刻痕中的朱色让细小的文字更容易辨认。'),
    (N'O', N'O-003', N'大型牛骨刻辞', N'exhibits/o-003.jpg',
     N'牛骨上的刻痕曾经填入朱色。正面记下一夜骤起的大风，背面还有来自北方的军情。'),
    (N'P', N'P-003', N'白陶刻纹豆', N'exhibits/p-003.jpg',
     N'浅盘下接喇叭形高足。沿器腹向下看，云雷纹、钱纹和回纹一层层变换，像给陶器系上了几条纹带。'),
    (N'W', N'W-001', N'嵌绿松石青铜戈', N'exhibits/w-001.jpg',
     N'横向伸出的戈援逐渐收成尖锋。把目光移向装柄的一端，细小的绿松石嵌在青铜上，色泽与铜身相映。'),
    (N'W', N'W-002', N'鸮首青铜斧', N'exhibits/w-002.jpg',
     N'刃口上方藏着一张鸮的脸。先找圆睁的双眼，再看头顶竖起的双耳，试着和鸮尊的造型作个比较。'),
    (N'W', N'W-003', N'饕餮纹玉戈', N'exhibits/w-003.jpg',
     N'玉戈借用了兵器的外形，却以玉料磨成，作礼仪之用。把视线从光洁的长刃移向另一端，可以看到细密的兽面纹。'),
    (N'Z', N'Z-001', N'青铜方卣', N'exhibits/z-001.jpg',
     N'卣是盛酒的器具。器盖与器身上下相合，方折的轮廓与弯曲的提梁相互映衬。'),
    (N'Z', N'Z-002', N'青铜爵', N'exhibits/z-002.jpg',
     N'爵的器口一端伸出长流，另一端翘起短尾。器身中段只有一圈窄窄的纹带，双眼就藏在卷曲的线条之间。'),
    (N'Z', N'Z-003', N'青铜斝', N'exhibits/z-003.jpg',
     N'把这件酒器与爵并排想象。斝也有三足和双柱，口沿却不向一侧伸出长流，显得宽阔而平整。'),
    (N'Z', N'Z-004', N'青铜觚', N'exhibits/z-004.jpg',
     N'觚的上端像花朵一样张开，中段收紧，到了圈足又向外舒展。沿着外缘看，两道弧线勾出了修长的器身。')
) AS v(categoryCode, code, name, photo, description)
JOIN dbo.T_Category c ON c.code = v.categoryCode
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.T_Exhibit e WHERE e.categoryId = c.id AND e.code = v.code
);
GO

SELECT c.code AS category, c.title, COUNT(e.id) AS exhibits
FROM dbo.T_Category c LEFT JOIN dbo.T_Exhibit e ON e.categoryId = c.id
GROUP BY c.code, c.title ORDER BY c.code;
GO
