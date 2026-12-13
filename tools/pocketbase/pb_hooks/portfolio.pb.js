// The workspace contains private content. Serve only these public routes.
routerAdd("GET", "/{path...}", (e) => {
    const route = e.request.pathValue("path");
    let file;
    if (route === "") {
        file = "index.html";
    } else if (/^(?:index\.html|404\.html|feed\.xml)$/.test(route)) {
        file = route;
    } else if (/^assets\/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(?:css|js|pdf|webp|svg)$/.test(route)) {
        file = route;
    } else if (/^(?:resume|(?:notes|projects|qualifications)\/[a-z0-9]+(?:-[a-z0-9]+)*)(?:\/|\/index\.html)?$/.test(route)) {
        file = route.replace(/(?:\/index\.html|\/)$/, "") + "/index.html";
    } else {
        throw new NotFoundError();
    }

    const root = $os.openRoot(".");
    try {
        // Reject symlinked directories and non-regular files, even inside the root.
        const parts = file.split("/");
        let path = "";
        try {
            for (let i = 0; i < parts.length; i++) {
                path += (i ? "/" : "") + parts[i];
                const info = root.lstat(path);
                if (i < parts.length - 1 ? !info.isDir() : info.mode() > 0o777) {
                    throw new NotFoundError();
                }
            }
        } catch (_) {
            throw new NotFoundError();
        }

        if (file.endsWith("/index.html") && !route.endsWith("/") && !route.endsWith("/index.html")) {
            const query = e.request.url.rawQuery;
            return e.redirect(308, "/" + route + "/" + (query ? "?" + query : ""));
        }
        return e.fileFS(root.fs(), file);
    } finally {
        root.close();
    }
});
