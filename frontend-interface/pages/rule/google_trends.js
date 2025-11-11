const googleTrends = require("google-trends-api");


module.exports.autoComplete = async (req, res) => {

	if (!req.query.q)
		return res.status(400).send("missing search term");

	let ret = await googleTrends.autoComplete({"keyword" : "linu"});
	if (!ret.default || !ret.default.topics)
		return res.send("[]");
	res.json(ret.default.topics);
};
