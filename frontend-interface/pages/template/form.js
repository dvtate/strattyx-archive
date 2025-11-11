const db = require("../../db");

const form = async (req, res, next) => {
    try {
        const { templateId } = req.params;
        const [template] = await db.queryProm(
            `SELECT t.title, t.subtitle, t.form, t.code
        FROM templates t WHERE t.templateId = ?`,
            [templateId]
        );

        const parameters = await db.queryProm(
            `SELECT p.name, p.tooltip, p.choice, p.freeformConstraints, p.transformations, p.choiceOptions, p.returnType,
            p.customHtmlElement, p.customHtmlElementAttrs, p.customHtmlElementValueAttr
        FROM templateParameters p WHERE p.templateId = ?`,
            [templateId]
        );

        res.send({
            template,
            parameters: (parameters || []).map(p => ({
                name: p.name,
                tooltip: p.tooltip ? p.tooltip : undefined, // convert null to undefined
                type: p.returnType,
                input: {
                    constraints: (p.freeformConstraints || '').split(','),
                    transformations: (p.transformations || '').split(','),
                    options: JSON.parse(p.choiceOptions),
                    type: p.choice,
                    customHtmlElement: p.customHtmlElement,
                    customHtmlElementAttrs: JSON.parse(p.customHtmlElementAttrs),
                    customHtmlValueAttr: p.customHtmlValueAttr,
                },
            }))
        });
    } catch (e) {
        next(e);
    }
}

module.exports = form;
