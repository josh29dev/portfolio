routerAdd("GET", "/editor/sign-in", (e) => {
    const auth = require(`${__hooks}/editor-session.js`);
    auth.privateHeaders(e);
    return auth.signInPage(e, 200, "");
});

routerAdd("POST", "/editor/sign-in", (e) => {
    const auth = require(`${__hooks}/editor-session.js`);
    auth.privateHeaders(e);
    auth.checkOrigin(e);
    const token = e.request.formValue("token").trim();
    if (!auth.superuser(e, token)) {
        return auth.signInPage(e, 401, "Enter a valid, unexpired PocketBase superuser token.");
    }
    auth.setSession(e, token);
    return e.redirect(303, "/editor/");
}, $apis.bodyLimit(8192));

routerAdd("POST", "/editor/sign-out", (e) => {
    const auth = require(`${__hooks}/editor-session.js`);
    auth.privateHeaders(e);
    auth.checkOrigin(e);
    auth.setSession(e, "");
    return e.redirect(303, "/editor/sign-in");
}, $apis.bodyLimit(8192));

routerAdd("GET", "/editor/{$}", (e) => {
    const auth = require(`${__hooks}/editor-session.js`);
    auth.privateHeaders(e);
    const session = auth.session(e);
    if (!session) return e.redirect(303, "/editor/sign-in");
    const html = toString($os.readFile("tools/editor.html"));
    // Serialize the record ID without allowing markup into the HTML attribute.
    const id = encodeURIComponent(session.user.id);
    return e.html(200, html.replace("__EDITOR_USER__", () => id));
});

routerAdd("GET", "/editor/{asset}", (e) => {
    const auth = require(`${__hooks}/editor-session.js`);
    auth.privateHeaders(e);
    if (!auth.session(e)) throw new UnauthorizedError();
    const asset = e.request.pathValue("asset");
    if (asset !== "editor.css" && asset !== "editor.js") throw new NotFoundError();
    return e.fileFS($os.dirFS("tools"), asset);
});

routerAdd("POST", "/editor/{action}", (e) => {
    const auth = require(`${__hooks}/editor-session.js`);
    auth.privateHeaders(e);
    auth.checkOrigin(e);
    const session = auth.session(e);
    if (!session) throw new UnauthorizedError();
    const action = e.request.pathValue("action");
    if (!["list", "load", "preview", "publish", "remove"].includes(action)) throw new NotFoundError();
    if (!/^application\/json(?:\s*;|$)/i.test(e.request.header.get("Content-Type"))) {
        throw new BadRequestError("Expected a JSON request.");
    }
    const cmd = $os.cmd("python3", "-B", "tools/note_editor.py", "--editor-action", action);
    cmd.env = cmd.environ().filter((item) => !item.startsWith("PORTFOLIO_POCKETBASE_TOKEN="));
    cmd.env = cmd.env.concat("PORTFOLIO_POCKETBASE_TOKEN=" + session.token);
    cmd.stdin = e.request.body;
    let result;
    try {
        result = JSON.parse(toString(cmd.output()));
    } catch (_) {
        throw new InternalServerError("The editor backend could not run. Check the Python Markdown dependency.");
    }
    return e.json(result.error ? 400 : 200, result);
}, $apis.bodyLimit(512000));
