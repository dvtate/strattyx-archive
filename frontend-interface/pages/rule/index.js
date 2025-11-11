const router = require("express").Router();

// search for google trends terms
router.get("/gtrends/search", 
    require("./google_trends").autoComplete);

// search for twitter users that we're tracking
router.get("/twitter/user/search",
    require("./twitter").search);

module.exports = router;