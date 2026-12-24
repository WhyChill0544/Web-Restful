/* ============================================================
   刻与铸｜商朝文物展 · 页面交互
   普通 JSON 接口复用 main.js 的 request(),
   文件上传用 FormData + $.ajax (processData / contentType 置 false).
   ============================================================ */

$(document).ready(function () {

    var basePath = $("body").data("base") || "";

    // 预览代数: 每次选图或清场均递增, 旧 FileReader 回调据此作废
    var previewSeq = 0;

    var state = {
        categories: [],
        categoriesLoaded: false,
        currentCategory: null,   // {id, code, title, icon}
        exhibits: [],
        index: 0,
        view: "cover",           // cover | board | manage
        requestToken: 0          // 丢弃迟到的旧响应
    };

    /**
     * 判断一个异步回调是否仍然对应当前画面.
     * 只在视图、分类和目标都还匹配时才允许更新界面,
     * 避免"操作 A 后立刻切到 B, A 的旧回调把 B 的画面改掉".
     */
    function stillOn(expectView, categoryId, exhibitId) {
        if (state.view !== expectView) return false;
        if (categoryId != null) {
            if (!state.currentCategory) return false;
            if (String(state.currentCategory.id) !== String(categoryId)) return false;
        }
        if (exhibitId != null) {
            var item = currentExhibit();
            if (!item || String(item.id) !== String(exhibitId)) return false;
        }
        return true;
    }

    /* ---------------- 通用工具 ---------------- */

    function api(path) {
        return basePath + "/api" + path;
    }

    // 图片键有三种: builtin:xxx 是随项目发布的默认资源,
    // upload:xxx 是运行时上传到部署目录之外的文件,
    // 其余(如 exhibits/b-001.jpg)是随项目发布的图片.
    // 这样内置图与上传图互不干扰, 已入库的演示记录也能继续用.
    function assetUrl(key) {
        if (!key) return "";
        if (key.indexOf("builtin:") === 0) return basePath + "/images/" + key.substring(8);
        if (key.indexOf("upload:") === 0) return basePath + "/api/image/" + key.substring(7);
        // 兼容早期演示数据里没有前缀的上传键
        if (key.indexOf("categories/") === 0) return basePath + "/api/image/" + key;
        return basePath + "/images/" + key;
    }

    function toast(message, isError) {
        var $feedback = $(".editor[open] .editor-feedback");
        if (isError && $feedback.length) {
            $feedback.text(message);
            return;
        }
        var $t = $("#toast");
        $t.text(message).toggleClass("is-error", !!isError).addClass("show");
        clearTimeout(toast._timer);
        toast._timer = setTimeout(function () {
            $t.removeClass("show");
        }, 2600);
    }

    function failMessage(xhr, fallback) {
        if (xhr && xhr.statusText === "timeout") return "请求超时，请刷新确认结果后再重试";
        if (!xhr || xhr.status === 0) return "网络请求失败，请确认服务已启动";
        if (xhr.responseJSON && xhr.responseJSON.description) return xhr.responseJSON.description;
        return fallback || ("请求失败（" + xhr.status + "）");
    }

    // 业务码非 0 也按失败处理
    function onResult(response, ok, fail) {
        if (!response) return fail("服务未返回数据");
        if (response.code !== 0) return fail(response.description || "操作失败");
        ok(response);
    }

    function show(view) {
        $("#toast").removeClass("show");
        $("#viewCover, #viewBoard, #viewManage").addClass("hidden");
        $("#" + view).removeClass("hidden");
        state.view = view === "viewBoard" ? "board"
            : (view === "viewManage" ? "manage" : "cover");
    }

    function requiredField(selector, message) {
        var $field = $(selector).attr("aria-invalid", "true").trigger("focus");
        $("#" + $field.attr("aria-errormessage")).text(message);
    }

    // 请求期间锁定提交按钮，避免双击保存或重复上传。
    function submitting(button, busy) {
        $(button).prop("disabled", busy).attr("aria-busy", busy ? "true" : null);
    }

    /* ---------------- 左侧功能区 ---------------- */

    // 保留数据库中的旧图标键，直接复用本地馆藏照片及其轮廓。
    var builtinIcons = {
        "builtin:default.svg": "exhibits/b-003.jpg",
        "builtin:bronze.svg": "exhibits/b-001.jpg",
        "builtin:jade.svg": "exhibits/j-001.jpg",
        "builtin:oracle.svg": "exhibits/o-001.jpg",
        "builtin:pottery.svg": "exhibits/p-001.jpg"
    };

    // 导航和管理表共用首张展品照片。空分类用自选图标或默认方鼎。
    function setCategoryPhoto(category, items) {
        if (items) {
            var photo = items.find(function (item) { return item.photo; });
            category.firstPhoto = photo ? photo.photo : "";
            category.count = items.length;
        }
        var key = category.icon || "builtin:default.svg";
        var fallback = assetUrl(builtinIcons[key] || key);
        var src = category.firstPhoto ? assetUrl(category.firstPhoto) : fallback;
        $(".category-photo[data-id='" + category.id + "']").each(function () {
            var $img = $(this);
            if ($img.attr("src") === src) return;
            $img.off("error").on("error", function () {
                if ($img.attr("src") !== fallback) {
                    $img.attr("src", fallback);
                } else {
                    $img.off("error").attr("src", assetUrl("builtin:default.svg") + "?v=ding2");
                }
            }).attr("src", src);
        });
        if (category.count != null) {
            $("#navCategories [data-id='" + category.id + "'] .nav-count")
                .text(category.count ? category.count + " 件展品" : "暂无展品");
        }
    }

    function updateCover() {
        var total = state.categories.reduce(function (sum, category) {
            return sum + category.count;
        }, 0);
        $("#collectionSummary").text(state.categories.length + " 个分类 · " + total + " 件展品");
        $("#enterHall").text(state.categories.length ? "进入展厅" : "添加分类").prop("disabled", false);
    }

    function renderNav() {
        var $wrap = $("#navCategories").empty();
        $.each(state.categories, function (i, c) {
            var $a = $("<a>").addClass("nav-item").attr("href", "#viewBoard")
                .attr("data-id", c.id).attr("title", c.title);
            var $icon = $("<span>").addClass("nav-icon").append(
                $("<img>").addClass("category-photo").attr("data-id", c.id).attr("alt", ""));
            var $text = $("<span>").addClass("nav-text")
                .append($("<span>").addClass("nav-name").text(c.title))
                .append($("<small>").addClass("nav-count").attr("aria-hidden", "true"));
            $a.append($icon, $text);
            $wrap.append($a);
            setCategoryPhoto(c);
        });
        if (!state.categories.length)
            $wrap.append($("<div id='navStatus'>").text("暂无分类"));
        markActiveNav();
    }

    function markActiveNav() {
        var id = state.currentCategory ? state.currentCategory.id : null;
        $(".nav-item").each(function () {
            var $el = $(this);
            var isManage = $el.attr("id") === "navManage";
            var active = isManage ? state.view === "manage" : id !== null && String($el.attr("data-id")) === String(id);
            $el.toggleClass("active", active).attr("aria-current", active ? "page" : null);
        });
    }

    /* ---------------- 分类列表 ---------------- */

    function categoryFeedback(message, error) {
        $("#categoryFeedback").text(message).toggleClass("is-error", !!error);
    }

    function categoryError(message) {
        categoryFeedback(message, true);
        if (state.view !== "manage") toast(message, true);
    }

    // 增删改或上传后自动重查列表，保留本次操作的服务器反馈。
    var categoryRequest = 0;
    function loadCategories(actionMessage) {
        var token = ++categoryRequest;
        categoryFeedback(actionMessage || "正在查询…");
        $("#navStatus").text("正在加载展品…");
        if (!state.categories.length) $("#enterHall").prop("disabled", true);
        function failed(message) {
            if (!state.categories.length) {
                state.categoriesLoaded = false;
                $("#navStatus").text("未能加载分类");
                $("#enterHall").text("重新加载").prop("disabled", false);
            }
            categoryError(message);
        }
        request("post", api("/category/list"), {}, function (response) {
            if (token !== categoryRequest) return;
            onResult(response, function (res) {
                var categories = res.data || [];
                state.categoriesLoaded = true;
                // 首图和数量随分类一起返回。数据没变时保留原节点，避免导航闪动。
                var unchanged = categories.length === state.categories.length && categories.every(function (c, i) {
                    var old = state.categories[i];
                    return old.id === c.id && old.title === c.title && old.code === c.code &&
                        old.icon === c.icon && old.count === c.count && old.firstPhoto === c.firstPhoto;
                });
                if (!unchanged || !categories.length) {
                    state.categories = categories;
                    renderCategoryTable();
                    renderNav();
                }
                updateCover();
                categoryFeedback(actionMessage || res.description);
            }, failed);
        }, function (xhr) {
            if (token === categoryRequest) failed(failMessage(xhr, "读取分类失败"));
        }, true);
    }

    /* ---------------- 展板 ---------------- */

    /**
     * 读取某分类的展品.
     * keepId 给定时, 重新加载后回到这一件(例如换图或改资料后仍停在原展品);
     * 未给定时从头开始(例如刚切换分类).
     */
    function loadExhibits(category, keepId, done) {
        if (typeof keepId === "function") { done = keepId; keepId = null; }
        // 回首页或删除分类后可能已经没有当前分类, 直接返回不请求
        if (!category || category.id == null) {
            if (typeof done === "function") done();
            return;
        }
        var token = ++state.requestToken;

        function failed(message) {
            if (token !== state.requestToken) return;
            if ($(".board").attr("aria-busy") === "true") {
                $(".board").removeAttr("aria-busy");
                $(".empty-note .empty-text").text("未能读取展品");
                $(".empty-note .empty-action").text("重新点击分类图片即可重试");
            }
            toast(message, true);
        }

        request("post", api("/exhibit/list"), { categoryId: category.id }, function (response) {
            // 迟到的旧请求不能盖掉新选择
            if (token !== state.requestToken) return;
            onResult(response, function (res) {
                state.exhibits = res.data || [];
                renderThumbnails();
                setCategoryPhoto(category, state.exhibits);
                updateCover();
                state.index = 0;
                if (keepId) {
                    for (var i = 0; i < state.exhibits.length; i++) {
                        if (String(state.exhibits[i].id) === String(keepId)) {
                            state.index = i;
                            break;
                        }
                    }
                }
                renderBoard();
                if (typeof done === "function") done();
            }, failed);
        }, function (xhr) {
            failed(failMessage(xhr, "读取展品失败"));
        }, true);
    }

    function currentExhibit() {
        if (!state.exhibits.length) return null;
        if (state.index < 0) state.index = 0;
        if (state.index >= state.exhibits.length) state.index = state.exhibits.length - 1;
        return state.exhibits[state.index];
    }

    // 只从惰性模板读取文本和允许的标签，不把粘贴的节点、样式或事件带入展板。
    function renderDescription(source) {
        var target = document.getElementById("exhibitDesc");
        var template = document.createElement("template");
        template.innerHTML = source;
        var allowed = ["p", "div", "br", "span", "strong", "b", "em", "i", "u", "mark", "sub", "sup", "ul", "ol", "li", "a"];
        var skip = ["script", "style", "noscript", "iframe", "object", "template", "svg", "math"];

        function copyChildren(from, into) {
            from.childNodes.forEach(function (node) {
                if (node.nodeType === Node.TEXT_NODE) {
                    into.appendChild(document.createTextNode(node.data));
                    return;
                }
                if (node.nodeType !== Node.ELEMENT_NODE || skip.includes(node.localName)) return;
                var tag = node.localName;
                var href = (node.getAttribute("href") || "").trim();
                if (!allowed.includes(tag) || (tag === "a" && !/^https?:\/\//i.test(href))) {
                    copyChildren(node, into);
                    return;
                }
                var clean = document.createElement(tag);
                if (tag === "a") {
                    clean.href = href;
                    clean.target = "_blank";
                    clean.rel = "noopener noreferrer";
                }
                copyChildren(node, clean);
                into.appendChild(clean);
            });
        }
        target.replaceChildren();
        copyChildren(template.content, target);
        if (!target.textContent.trim()) target.textContent = "暂无介绍，选择「修改」可补充展品资料。";
        target.scrollTop = 0;
    }

    // 只在重新读取本分类时生成缩略图，翻页沿用原有按钮和焦点。
    function renderThumbnails() {
        var $strip = $("#boardThumbnails").empty();
        $.each(state.exhibits, function (i, item) {
            var $button = $("<button type='button'>").attr({
                title: item.name,
                "aria-label": "查看第" + (i + 1) + "件：" + item.name
            }).appendTo($strip);
            if (item.photo) {
                $("<img alt='' loading='lazy'>").one("error", function () {
                    $button.text(i + 1);
                }).attr("src", assetUrl(item.photo)).appendTo($button);
            } else {
                $button.text(i + 1);
            }
        });
    }

    function renderBoard(loading) {
        var cat = state.currentCategory;
        var item = currentExhibit();
        var total = state.exhibits.length;

        $(".board").attr("aria-busy", loading ? "true" : null);
        $("#btnAdd").prop("disabled", !!loading);
        $("#boardCounter").toggleClass("hidden", !!loading);
        $("#boardCounter b").text(item ? state.index + 1 : 0);
        $("#boardCounter span").text(total);
        $("#exhibitCategory, #stageCategory").text(cat ? cat.title : "—");
        var $strip = $("#boardThumbnails");
        if (loading) $strip.empty();
        if (item) {
            var active = $strip.children().removeAttr("aria-current").eq(state.index).attr("aria-current", "true")[0];
            if ($strip[0].scrollWidth > $strip[0].clientWidth) {
                active.scrollIntoView({ block: "nearest", inline: "nearest" });
            }
        }

        // 每次渲染先复位图片区域, 清掉上一件留下的 src / alt / 内联 display,
        // 再按 空分类 / 有展品无图 / 正常图片 三种状态分别设置
        var $figure = $("#boardFigure");
        var $image = $("#boardImage");
        $figure.removeClass("is-empty no-photo");
        $(".board").toggleClass("is-empty", !item);
        $image.off("error").removeAttr("src").attr("alt", "").css("display", "");

        if (!item) {
            $figure.addClass("is-empty");
            $image.hide();
            $(".empty-note .empty-text").text(loading ? "正在读取展品…" : "本类尚无展品");
            $(".empty-note .empty-action").text(loading ? "" : "选择「新增」添加第一件展品");
            $("#exhibitId").text("—");
            $("#exhibitCode").text("—");
            $("#exhibitDesc").text("");
        } else {
            var url = item.photo ? assetUrl(item.photo) : "";
            if (url) {
                $image.one("error", function () {
                    $image.hide();
                    $figure.addClass("no-photo");
                }).attr("src", url).attr("alt", item.name);
            } else {
                // 有记录但还没传图: 显示"待上传图片", 不能显示成空分类
                $figure.addClass("no-photo");
                $image.hide();
            }
            $("#exhibitId").text(item.id);
            $("#exhibitCode").text(item.code);
            renderDescription(item.description || "");
        }

        var name = item ? item.name : (cat ? cat.title : "");
        $("#exhibitName").text(name).toggleClass("long-name", name.length > 10).scrollTop(0);
        $(".label-fields").scrollTop(0);

        // 首尾边界与空状态
        $("#btnPrev").prop("disabled", !item || state.index <= 0);
        $("#btnNext").prop("disabled", !item || state.index >= total - 1);
        $("#btnEdit").prop("disabled", !item);
        $("#btnDelete").prop("disabled", !item);
        $("#btnUpload").prop("disabled", !item);

        hideEditors();
        markActiveNav();
    }

    function selectExhibit(index) {
        if (index < 0 || index >= state.exhibits.length || index === state.index) return;
        var $focused = $(document.activeElement);
        state.index = index;
        renderBoard();
        // 翻到首尾时，原按钮可能被禁用，把焦点交给当前缩略图。
        if ($focused.closest("#boardThumbnails").length || $focused.is(".page-turn:disabled")) {
            $("#boardThumbnails [aria-current]").trigger("focus");
        }
    }

    function openCategory(category) {
        state.currentCategory = category;
        show("viewBoard");
        // 清掉上一类的展品与任何未确认的选图, 避免闪烁旧数据或换错图
        state.exhibits = [];
        state.index = 0;
        renderBoard(true);
        loadExhibits(category);
    }

    /* ---------------- 展品表单 ---------------- */

    // 关闭时清除上次选图及校验信息，防止带到下一件展品。
    function hideEditors() {
        $(".editor[open]").each(function () { this.close(); });
        $(".editor-feedback").empty();
        $("#exhibitEditor [aria-invalid]").removeAttr("aria-invalid");
        resetUploadEditors();
    }

    function resetUploadEditors() {
        $("#uploadEditor").removeAttr("data-target-id");
        $("#iconEditor").addClass("hidden").removeAttr("data-icon-id");
        $("#fFile, #cFile").val("");
        $("#btnIconSave, #btnUploadSave").prop("disabled", true).removeAttr("aria-busy");
        $("#exhibitFilename, #iconFilename").text("未选择文件").removeAttr("title");
        $("#categoryBody tr").removeClass("uploading");
        previewSeq++;
        $("#exhibitPreview, #categoryPreview").addClass("hidden").removeAttr("src");
    }

    /** 在本地预览选中的图片, 不经过服务器 */
    function previewFile(input, imgSelector, filenameSelector, saveSelector) {
        $(".editor-feedback").empty();
        var seq = ++previewSeq;
        var file = input.files[0];
        var $img = $(imgSelector).addClass("hidden").removeAttr("src");
        var $save = $(saveSelector).prop("disabled", true).removeAttr("aria-busy");
        var $name = $(filenameSelector).text("未选择文件").removeAttr("title");

        function fail(message) {
            if (seq !== previewSeq) return;
            input.value = "";
            $img.addClass("hidden").removeAttr("src");
            $name.text("未选择文件").removeAttr("title");
            toast(message, true);
        }

        if (!file) return;
        if (!/^image\/(jpe?g|png|gif)$/i.test(file.type) && !/\.(jpe?g|png|gif)$/i.test(file.name)) {
            return fail("请选择 JPG、PNG 或 GIF 图片");
        }
        if (file.size > 5 * 1024 * 1024) return fail("图片不能超过 5 MB");
        $name.text(file.name).attr("title", file.name);

        var reader = new FileReader();
        reader.onerror = function () { fail("无法读取图片，请重新选择"); };
        reader.onload = function (e) {
            if (seq !== previewSeq) return;
            $img.off("load error").one("error", function () {
                fail("图片无法预览，请重新选择");
            }).one("load", function () {
                if (seq !== previewSeq) return;
                $img.removeClass("hidden");
                $save.prop("disabled", false);
            }).attr("src", e.target.result);
        };
        reader.readAsDataURL(file);
    }

    function openExhibitForm(item) {
        var cat = state.currentCategory;
        if (!cat) return;
        hideEditors();
        $("#exhibitEditorTitle").text(item ? "修改展品" : "新增展品");
        $("#fCode").val(item ? item.code : "");
        $("#fName").val(item ? item.name : "");
        $("#fDesc").val(item ? item.description : "");
        $("#fCategory").text(cat.title).attr("title", cat.title);
        $("#exhibitEditor").attr("data-edit-id", item ? item.id : null)[0].showModal();
    }

    function openUploadForm() {
        var item = currentExhibit();
        if (!item) return;
        hideEditors();
        $("#uploadTarget").text(item.name + "（" + item.code + "）");
        $("#uploadEditor").attr("data-target-id", item.id)[0].showModal();
    }

    function saveExhibit() {
        var cat = state.currentCategory;
        if (!cat) return;
        var editId = $("#exhibitEditor").attr("data-edit-id");
        var payload = {
            code: $.trim($("#fCode").val()),
            name: $.trim($("#fName").val()),
            description: $.trim($("#fDesc").val()),
            categoryId: cat.id
        };
        if (!payload.code) return requiredField("#fCode", "请填写展品编号");
        if (!payload.name) return requiredField("#fName", "请填写展品名称");

        var isEdit = !!editId;
        if (isEdit) payload.id = Number(editId);

        submitting("#btnSave", true);
        request("post", api(isEdit ? "/exhibit/update" : "/exhibit/add"), payload, function (response) {
            submitting("#btnSave", false);
            onResult(response, function (res) {
                // 保存期间若已切到别的分类，只提示不回写界面
                toast(res.description);
                if (!stillOn("board", cat.id)) return;
                // 保存后停在刚保存的那一件
                var savedId = res.data && res.data.id;
                hideEditors();
                loadExhibits(cat, savedId, function () {
                    $(isEdit ? "#btnEdit" : "#btnAdd").trigger("focus");
                });
            }, function (msg) { toast(msg, true); });
        }, function (xhr) {
            submitting("#btnSave", false);
            toast(failMessage(xhr, "保存失败"), true);
        }, true);
    }

    function deleteExhibit() {
        var item = currentExhibit();
        var cat = state.currentCategory;
        if (!item || !cat) return;
        if (!window.confirm("确认删除展品「" + item.name + "」？此操作不可撤销。")) return;

        var keepIndex = state.index;
        var deletingId = item.id;
        request("post", api("/exhibit/delete"), { id: deletingId, categoryId: cat.id }, function (response) {
            onResult(response, function (res) {
                toast(res.description);
                if (!stillOn("board", cat.id)) return;
                // 删除后由 loadExhibits 从头加载, 再按原位置收敛到相邻记录
                loadExhibits(cat, null, function () {
                    if (state.exhibits.length) {
                        state.index = Math.min(keepIndex, state.exhibits.length - 1);
                        renderBoard();
                    }
                });
            }, function (msg) { toast(msg, true); });
        }, function (xhr) {
            toast(failMessage(xhr, "删除失败"), true);
        }, true);
    }

    // 只在提交时将文件名转为 ASCII，避免 RESTEasy 解析中文文件名时丢失文件字段。
    function appendImage(fd, file) {
        fd.append("file", file, file.name.replace(/[^\w.-]/g, "_"));
    }

    function uploadExhibitPhoto() {
        var targetId = $("#uploadEditor").attr("data-target-id"); // 打开弹窗时锁定的展品 ID
        var cat = state.currentCategory;
        var input = $("#fFile")[0];
        if (!targetId || !cat) { toast("请先选择要换图的展品", true); return false; }
        if (!input.files || !input.files.length) { toast("请选择图片文件", true); return false; }

        var fd = new FormData();
        fd.append("id", targetId);
        fd.append("categoryId", cat.id);
        appendImage(fd, input.files[0]);

        var seq = previewSeq;
        submitting("#btnUploadSave", true);
        $.ajax({
            url: api("/upload/exhibit"),
            method: "POST",
            data: fd,
            timeout: 30000,
            processData: false,
            contentType: false,
            success: function (response) {
                // 回调只在仍停在这个分类、这件展品时才刷新界面
                if (seq !== previewSeq || !stillOn("board", cat.id, targetId)) return;
                onResult(response, function (res) {
                    toast(res.description);
                    hideEditors();
                    loadExhibits(cat, targetId, function () { $("#btnUpload").trigger("focus"); });
                }, function (msg) { toast(msg, true); });
            },
            error: function (xhr) {
                if (seq === previewSeq) toast(failMessage(xhr, "上传失败"), true);
            },
            complete: function () {
                if (seq === previewSeq) submitting("#btnUploadSave", false);
            }
        });
        return false;
    }

    /* ---------------- 分类管理 ---------------- */

    function renderCategoryTable() {
        var $body = $("#categoryBody").empty();
        $("#categoryCount").text("共 " + state.categories.length + " 个分类");
        if (!state.categories.length) {
            $body.append($("<tr>").append(
                $("<td>").attr("colspan", 5).text("尚无分类，请在上方填写编号和标题后添加记录。")
            ));
            return;
        }
        $.each(state.categories, function (i, c) {
            var $tr = $($("#categoryTableRow").html()).attr("data-id", c.id)
                .toggleClass("editing", $("#cId").val() === String(c.id));
            $tr.find("[prop='id']").text(c.id);
            $tr.find("[prop='code']").text(c.code);
            $tr.find("[prop='title']").text(c.title);
            $tr.find("[prop='icon'] img").attr("data-id", c.id).attr("alt", c.title);
            $body.append($tr);
        });
    }

    function findCategory(id) {
        for (var i = 0; i < state.categories.length; i++) {
            if (String(state.categories[i].id) === String(id)) return state.categories[i];
        }
        return null;
    }

    function editCategory(cat) {
        $("#categoryValidation").empty();
        $("#categoryConsole [aria-invalid]").removeAttr("aria-invalid");
        $("#cId").val(cat ? cat.id : "");
        $("#cCode").val(cat ? cat.code : "");
        $("#cTitle").val(cat ? cat.title : "");
        $("#categoryConsole").toggleClass("editing", !!cat);
        $("#btnCategorySave").prop("disabled", !cat);
        $("#btnAddCategory").text(cat ? "取消编辑" : "添加记录");
        $("#categoryBody tr").removeClass("editing");
        if (cat) {
            resetUploadEditors();
            $("#categoryBody tr[data-id='" + cat.id + "']").addClass("editing");
            $("#cCode").trigger("focus");
        }
    }

    function saveCategory() {
        var editId = $("#cId").val();
        var payload = {
            code: $.trim($("#cCode").val()),
            title: $.trim($("#cTitle").val())
        };
        if (!payload.code) return requiredField("#cCode", "请填写分类编号");
        if (!payload.title) return requiredField("#cTitle", "请填写分类标题");
        if (editId) payload.id = Number(editId);

        var button = editId ? "#btnCategorySave" : "#btnAddCategory";
        submitting(button, true);
        request("post", api(editId ? "/category/update" : "/category/add"), payload, function (response) {
            submitting(button, false);
            onResult(response, function (res) {
                editCategory(null);
                loadCategories(res.description);
                $("#cCode").trigger("focus");
            }, categoryError);
        }, function (xhr) {
            submitting(button, false);
            categoryError(failMessage(xhr, "保存失败"));
        }, true);
    }

    function deleteCategory(id) {
        var cat = findCategory(id);
        if (!cat) return;
        if (!window.confirm("确认删除分类「" + cat.title + "」？\n若该分类下仍有展品，系统将拒绝删除。")) return;

        request("post", api("/category/delete"), { id: cat.id }, function (response) {
            onResult(response, function (res) {
                if ($("#cId").val() === String(cat.id)) editCategory(null);
                if ($("#iconEditor").attr("data-icon-id") === String(cat.id)) resetUploadEditors();
                loadCategories(res.description);
            }, categoryError);
        }, function (xhr) {
            categoryError(failMessage(xhr, "删除失败"));
        }, true);
    }

    function uploadCategoryIcon() {
        // 目标在打开面板时就锁定
        var targetId = $("#iconEditor").attr("data-icon-id");
        if (!targetId) { toast("请先选择要换图的分类", true); return; }
        var input = $("#cFile")[0];
        if (!input.files || !input.files.length) { toast("请选择图标文件", true); return; }

        var fd = new FormData();
        fd.append("id", targetId);
        appendImage(fd, input.files[0]);

        var seq = previewSeq;
        submitting("#btnIconSave", true);
        $.ajax({
            url: api("/upload/category"),
            method: "POST",
            data: fd,
            timeout: 30000,
            processData: false,
            contentType: false,
            success: function (response) {
                onResult(response, function (res) {
                    if (seq === previewSeq) resetUploadEditors();
                    var category = findCategory(targetId);
                    var note = category && category.firstPhoto ? "。导航和列表优先显示展品首图。" : "";
                    loadCategories(res.description + note);
                }, categoryError);
            },
            error: function (xhr) {
                if (seq === previewSeq) categoryError(failMessage(xhr, "上传失败"));
            },
            complete: function () {
                if (seq === previewSeq) submitting("#btnIconSave", false);
            }
        });
    }

    /* ---------------- 事件绑定 ---------------- */

    $("#cCode, #cTitle, #fCode, #fName, #fDesc").on("input", function () {
        if ($.trim(this.value)) $(this).removeAttr("aria-invalid");
        var $form = $(this).closest("#categoryConsole, #exhibitEditor");
        if (!$form.find("[aria-invalid]").length) {
            $("#categoryValidation, #exhibitValidation").empty();
        }
    });

    $("#enterHall").on("click", function () {
        if (!state.categoriesLoaded) {
            $("#toast").removeClass("show");
            loadCategories();
            return;
        }
        var first = state.categories.find(function (cat) { return cat.firstPhoto; });
        if (state.categories.length) openCategory(first || state.categories[0]);
        else $("#navManage").trigger("click");
    });

    $("#brandHome, #backHome").on("click", function () {
        state.requestToken++;
        hideEditors();
        state.currentCategory = null;
        state.exhibits = [];
        state.index = 0;
        show("viewCover");
        markActiveNav();
    });

    $("#navManage").on("click", function (event) {
        event.preventDefault();
        state.requestToken++;
        hideEditors();
        show("viewManage");
        state.currentCategory = null;
        editCategory(null);
        markActiveNav();
        loadCategories();
    });

    $("#navCategories").on("click", ".nav-item", function (event) {
        event.preventDefault();
        var id = $(this).attr("data-id");
        var cat = findCategory(id);
        if (cat) openCategory(cat);
    });

    $("#boardThumbnails").on("click", "button", function () {
        selectExhibit($(this).index());
    });
    $("#btnPrev").on("click", function () { selectExhibit(state.index - 1); });
    $("#btnNext").on("click", function () { selectExhibit(state.index + 1); });

    $("#btnAdd").on("click", function () { openExhibitForm(null); });
    $("#btnEdit").on("click", function () { openExhibitForm(currentExhibit()); });
    $("#btnDelete").on("click", deleteExhibit);
    $("#btnUpload").on("click", openUploadForm);

    $("#btnSave").on("click", saveExhibit);
    $("#btnCancel, #btnUploadCancel").on("click", hideEditors);
    $(".editor").on("cancel", function (event) {
        event.preventDefault();
        hideEditors();
    });
    $("#btnUploadSave").on("click", uploadExhibitPhoto);
    $("#fFile").on("change", function () {
        previewFile(this, "#exhibitPreview", "#exhibitFilename", "#btnUploadSave");
    });

    $("#btnRefresh").on("click", function () {
        // 即使数据没变也给出反馈，连续点击时从头播放，不排队。
        var dim = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? .82 : .36;
        $(".mgr-list").stop(true, true).fadeTo(95, dim).fadeTo(280, 1);
        resetUploadEditors();
        editCategory(null);
        loadCategories();
    });
    $("#btnAddCategory").on("click", function () {
        var id = $("#cId").val();
        if (id) {
            editCategory(null);
            $("#categoryBody tr[data-id='" + id + "'] [data-act='edit']").trigger("focus");
        } else saveCategory();
    });
    $("#btnCategorySave").on("click", saveCategory);
    $("#btnIconSave").on("click", uploadCategoryIcon);
    $("#btnIconCancel").on("click", function () {
        var id = $("#iconEditor").attr("data-icon-id");
        resetUploadEditors();
        $("#categoryBody tr[data-id='" + id + "'] [data-act='icon']").trigger("focus");
    });
    $(document).on("keydown", function (event) {
        if (event.originalEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if ($(".editor[open]").length) return;
        if (state.view === "board" && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
            event.preventDefault();
            selectExhibit(state.index + (event.key === "ArrowLeft" ? -1 : 1));
            return;
        }
        if (event.key !== "Escape") return;
        var $cancel = $("#btnIconCancel:visible, #categoryConsole.editing:visible #btnAddCategory");
        if ($cancel.length) {
            event.preventDefault();
            $cancel.trigger("click");
        }
    });
    $("#cFile").on("change", function () {
        previewFile(this, "#categoryPreview", "#iconFilename", "#btnIconSave");
    });

    $("#categoryBody").on("click", "button", function () {
        var act = $(this).attr("data-act");
        var id = $(this).closest("tr").attr("data-id");
        if (act === "edit") editCategory(findCategory(id));
        if (act === "del") deleteCategory(id);
        if (act === "icon") {
            // 每次打开都先清空旧文件和预览, 避免沿用上一次选择的图
            hideEditors();
            $("#iconEditor").attr("data-icon-id", id).removeClass("hidden");
            $(this).closest("tr").addClass("uploading");
            $("#iconTarget").text(id);
            var category = findCategory(id);
            $("#iconTitle").text(category.title).attr("title", category.title);
            $("#iconHint").text(category.firstPhoto
                ? "本类优先显示展品首图，无图时显示此图标。"
                : "此图标将显示在分类导航和管理列表中。");
            $("#iconFilename").text("JPG、PNG 或 GIF，最大 5 MB");
            $("#cFile").trigger("focus");
        }
    });

    /* ---------------- 启动 ---------------- */

    show("viewCover");
    loadCategories();
});
