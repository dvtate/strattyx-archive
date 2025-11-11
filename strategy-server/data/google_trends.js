const googleTrends = require('google-trends-api');

/*
googleTrends.interestOverTime({keyword: ["dogs", "cats", "pineapple", "rabbit", "circle"]})
.then(res => console.log(res))
*/


/*
googleTrends.realTimeTrends({
    geo: 'US',
    category: 'all',
}, function(err, results) {
  if (err) {
    console.log(err);
  } else {
    console.log(JSON.parse(results).storySummaries);
  }
});
*/



// todo look into ratelimiting
