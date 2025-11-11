const router = require("express").Router();

// render a form
router.get("/:templateId", require("./form"));

// show list of templates to choose from
router.get("/templates/list", require("./list"));

module.exports = router;
