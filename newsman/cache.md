# Project overview
- This monolithic program is actually split into two components:
    1. tracker (track.py): reads news feeds, adds articles to db [and cache*]
        - only one instance
    2. api server (app.py): serves api endpoints, reads from db [and cache*]
        - multiple instances
## What about cache?
- Currently every instance has it's own in memory cache
- In addition different instances have separate caches

## Problems
- restarting tracker service also resets cache causing it to re-read 3hrs of articles
- because articles aren't in cache, the api server usually has to scrape articles again if we need full text
- autoscaling + loadbalancing doesn't give ideal performance

## What we want
- AWS elasicache + redis/memcached + ec2 autoscaling + loadbalancing
- needed to sell this as separate service
