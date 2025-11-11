const form = async (req, res, next) => {
    try {
        const { templateId } = req.params;
        const [[template]] = await req.ctx.pool.query(
            `SELECT t.title, t.subtitle, t.form, t.code
        FROM templates t WHERE t.templateId = ?`,
            [templateId]
        );

        const [parameters] = await req.ctx.pool.query(
            `SELECT p.name, p.tooltip, p.choice, p.freeformConstraints, p.transformations, p.choiceOptions
        FROM templateParameters p WHERE p.templateId = ?`,
            [templateId]
        );

        res.send({
            template,
            parameters: (parameters || []).map(p => ({
                name: p.name,
                tooltip: p.tooltip ? p.tooltip : undefined, // convert null to undefined
                choice: p.choice,
                freeformConstraints: (p.freeformConstraints || '').split(','),
                transformations: (p.transformations || '').split(','),
                choiceOptions: p.choiceOptions,
            }))
        });
    } catch (e) {
        next(e);
    }
}

module.exports = form;
