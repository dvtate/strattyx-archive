# twitter-server

we have a lot of different sources for twitter data so we're gonna have to use all of them to leverage things like ratelimiting and ui changes that break solutions that involve scraping


## Database tables
Thinking about using a separate database for this...


## How to get user feeds
- user_timeline
    - This has a rate-limit of 100k calls / 24hours
    - we can only use this ep for backtesting
- home_timeline
    - using a bot account, we follow all the users we want to track
    - every minute we check our home feed and add posts to database
    - if posts come in too quickly we might miss some
    - no limit on trackable users
    - when asked for recent user posts, we check database
- streams
    - add all the users we need to track to stream call
    - can only track 5000 users
    - should be used for priority users since its realtime
    - when new post event received we add post to db
    - when asked for recent user posts, we check database
- twitrss.me
    - scrape twitrss.me and add posts new posts to db (use date)
    - rarely updated and breaks when twitter does ui changes

#### Which twitter users are we following
- stream: real-time via events
- follow: regularly parsed


```sql
CREATE TABLE twitterUserTrackers (
    username VARCHAR(15) PRIMARY KEY,
    userId BIGINT UNSIGNED NOT NULL,
    followType ENUM('stream', 'follow') NOT NULL
) DEFAULT CHARSET=utf8mb4;
```


#### Posts from users
```sql
CREATE TABLE twitterFeed (
    tweetId BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    username VARCHAR(15) NOT NULL,
    postBody TEXT NOT NULL,
    ts BIGINT UNSIGNED NOT NULL
) DEFAULT CHARSET=utf8mb4;
```

#### Control table for following users
```sql
CREATE TABLE twitterSubscription (
    lastTweetId BIGINT UNSIGNED NOT NULL
);
INSERT INTO twitterSubscription VALUES (1);
```
