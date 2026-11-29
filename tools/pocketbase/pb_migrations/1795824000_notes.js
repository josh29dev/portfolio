migrate((app) => {
    const notes = new Collection({
        type: "base",
        name: "portfolio_notes",
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
            { type: "text", name: "slug", required: true, max: 100, pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" },
            { type: "text", name: "title", required: true },
            { type: "text", name: "topic", required: true },
            { type: "text", name: "summary", required: true },
            { type: "text", name: "body", required: true, max: 500000 },
            { type: "select", name: "mode", required: true, maxSelect: 1, values: ["markdown", "html"] },
            { type: "select", name: "status", required: true, maxSelect: 1, values: ["draft", "published", "archived"] },
        ],
        indexes: ["CREATE UNIQUE INDEX idx_portfolio_notes_slug ON portfolio_notes (slug)"],
    });
    app.save(notes);
}, (app) => {
    app.delete(app.findCollectionByNameOrId("portfolio_notes"));
});
