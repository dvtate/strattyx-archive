

const router = require("express").Router();
const news = require("./news");
const history = require("./price_history");
const { requireAuthMiddleware } = require("../../auth");


// unprotected endpoints
router.get("/quote/:asset/history/embed", history.embed);
router.get("/quote/:asset/history", history.data);
router.get("/news/:symbol/embed", news.embed);

// protected endpoints 
router.use(requireAuthMiddleware);
router.get("/list/:type/:p", require("./list"));
router.get("/quote/:asset", require("./quote"));
router.get("/news/:symbol", news.gnews);

// news headlines
router.get("/:asset/news", news.top);
// shortcuts to popular symbols
router.get("/:asset/top", require("./top"));

module.exports = router;