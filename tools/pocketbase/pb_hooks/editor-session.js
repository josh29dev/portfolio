const cookieName = "portfolio_editor_session";

function privateHeaders(e) {
    const headers = e.response.header();
    headers.set("Cache-Control", "no-store");
    // no-referrer can turn the Origin of a same-origin form POST into "null".
    headers.set("Referrer-Policy", "same-origin");
    headers.set("X-Frame-Options", "DENY");
    headers.set("Content-Security-Policy",
        "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; " +
        "connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
}

function checkOrigin(e) {
    const origin = (e.isTLS() ? "https://" : "http://") + e.request.host;
    if (e.request.header.get("Origin") !== origin) {
        throw new ForbiddenError();
    }
}

function superuser(e, token) {
    if (!token) return null;
    try {
        const record = e.app.findAuthRecordByToken(token, "auth");
        return record.isSuperuser() ? record : null;
    } catch (_) {
        return null;
    }
}

function session(e) {
    let token;
    try {
        token = e.request.cookie(cookieName).value;
    } catch (_) {
        return null;
    }
    const user = superuser(e, token);
    return user ? { user, token } : null;
}

function setSession(e, token) {
    e.setCookie(new Cookie({
        name: cookieName,
        value: token,
        path: "/editor",
        httpOnly: true,
        secure: e.isTLS(),
        sameSite: 3,
        maxAge: token ? 0 : -1,
    }));
}

function signInPage(e, status, message) {
    const html = toString($os.readFile("tools/editor-sign-in.html"));
    return e.html(status, html.replace("__SIGN_IN_STATUS__", message));
}

module.exports = { privateHeaders, checkOrigin, superuser, session, setSession, signInPage };
