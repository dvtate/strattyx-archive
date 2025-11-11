
import feedparser
import multiprocessing
import time
import datetime
import calendar
import threading
from functools import reduce
import signal

import sources
#import testing_sources as sources
import scrape
import db

import sys

# stop hanging up on bad feeds
import socket
socket.setdefaulttimeout(10)

debug_verbose = "-v" in sys.argv or "--verbose" in sys.argv

# when was given feed last processed
feed_proc_dates = {}

# prevent scraping when we can
article_cache = {}

# remove old entries, probably won't need them again
def manage_cache():
    keys = tuple(article_cache.keys())
    entries = len(keys)
    for key in keys:
        if time.time() - article_cache[key]["ts"] > 60 * 12:
            del article_cache[key]
    print("removed %s cache entries" % (entries - len(article_cache.keys())))


# get all articles from feed url
def get_feed(feed_url):
    if debug_verbose:
        print("getting feed: ", feed_url)
        sys.stdout.flush()
    feed = feedparser.parse(feed_url)
    feed = feed["entries"] if "entries" in feed else feed["items"]

    def strip_item(item):
        # print([ m for m in item.keys() ])
        # only take what we need
        date = None
        if "updated_parsed" in item and item["updated_parsed"]:
            date = calendar.timegm(item["updated_parsed"])
        elif "published_parsed" in item and item["published_parsed"]:
            date = calendar.timegm(item["published_parsed"])
        elif debug_verbose:
            print("item no date, feed: ", feed_url)

        url = ""
        if "id" in item and item["id"] and item["id"][0] == 'h':
            url = item["id"]
        elif "link" in item:
            url = item["link"]
        elif "date" in item:
            url = item["url"]
        else:
            print("feed item missing url/link wtf", feed_url)

        return {
            "url" : url,
            "date" : date,
        }

    feed = map(strip_item, feed)

    def good_item(item):

        # no date, assume it's new :(
        if not item["date"]:
            # cnn has ads in feed that don't have dates so we ignore them :D
            return False

        # on startup read from past 3hrs
        if feed_url not in feed_proc_dates and time.time() - item["date"] < 60 * 60 * 3:
            return True

        # new item
        if feed_url in feed_proc_dates and item["date"] > feed_proc_dates[feed_url]:
            return True

        return False

    feed = tuple(filter(good_item, feed))

    # update last processed date
    dates = tuple(map(lambda i: i["date"], feed))
    if len(dates):
        feed_proc_dates[feed_url] = max(dates)

    return feed

# download, parse, nlp
def loadFeeds():

    # fetch feeds
    start_ts = time.time()

    print(datetime.datetime.now(), "downloading feeds...")

    nprocs = multiprocessing.cpu_count() * 2
    feed_articles = None

    if debug_verbose:
        feed_articles = tuple(map(get_feed, sources.feeds))
    else:
        with multiprocessing.Pool(processes = nprocs) as pool:
            feed_articles = tuple(pool.map(get_feed, sources.feeds))

    get_feeds_ts = time.time()

    print("[", get_feeds_ts - start_ts, "s ] downloaded feeds")

    print(datetime.datetime.now(), "scraping articles...")

    # scrape, read, nlp on all articles
    feed_content = None
    feed_content = tuple(map(scrape.scrape_urls,
        tuple(map(lambda f:
            tuple(map(lambda f:
                article_cache[f["url"]] if f["url"] in article_cache else f["url"],
            f)),
        feed_articles))))

    scrape_ts = time.time()
    print('[', scrape_ts - get_feeds_ts, "s ] scraped", reduce(lambda t, f: t + len(f), feed_articles, 0), " articles")

    # newspaper sometimes can't find dates... so try to use date from rss
    for i, articles in enumerate(feed_articles):
        for j, a in enumerate(articles):
            if feed_content[i][j] and not feed_content[i][j]["date"]:
                feed_content[i][j]["date"] = a["date"] #feed_articles[i][j]["date"]
            if feed_content[i][j] and not feed_articles[i][j]["date"]:
                feed_articles[i][j]["date"] = feed_content[i][j]["date"]

    # add articles to cache
    new_articles = 0
    for feed in feed_content:
        for article in feed:
            if article and article["url"] not in article_cache:
                article_cache[article["url"]] = article
                new_articles += 1

    print('[', time.time() - scrape_ts, "s ] updated cache w/ ", new_articles, "new articles")

    return feed_articles, feed_content

def add_to_db(articles, contents):

    print(datetime.datetime.now(), "updating db...")
    start_ts = time.time()


    # urls in same structure as content
    urls = tuple(map(lambda f: tuple(map(lambda a: a["url"], f)), articles))

    # add to articles db
    cmd = "INSERT IGNORE INTO articles (ts, link, title, keywords, summary) VALUES (%s, %s, %s, %s, %s);"
    vals = reduce(lambda a,v: a+tuple(v),
                map(lambda urls, cs: map(lambda url, c:
                    (c["date"], url, c["title"], c["keywords"], c["summary"]),
                    urls, filter(lambda c: not not c, cs)),
            urls, contents), ())

    # run sql
    cur = db.rw_conn.cursor()
    cur.executemany(cmd, vals)
    db.rw_conn.commit()
    cur.close()

    # need article id's
    article_urls = reduce(lambda a,b: a+b, urls, ())
    cmd = "SELECT articleId, link FROM articles WHERE link IN (" + ','.join(map(repr, article_urls)) + ");"
    cur = db.ro_conn.cursor()
    cur.execute(cmd)

    # dict { url: id }
    article_ids = dict(map(lambda a: (a[1], a[0]), cur.fetchall()))
    cur.close()

    cmd = "INSERT IGNORE INTO feeds (ts, feed, articleId) VALUES ( %s, %s, %s );"
    vals = []
    for i, feed in enumerate(articles):
        arr = []
        for j, a in enumerate(feed):
            url = ""
            if a and a["url"] in article_ids:
                url = article_ids[a["url"]]
            elif a and contents and contents[i][j] and contents[i][j]["url"] in article_ids:
                url = article_ids[contents[i][j]["url"]]
            else:
                continue

            # article > 5mins old
            # if time.time() - a["date"] > 5 * 60:
            #     print("article", time.time() - a["date"], "seconds old")

            arr.append((time.time(), sources.feeds[i], article_ids[a["url"]]))
        for e in arr:
            vals.append(e)

    cur = db.rw_conn.cursor()
    cur.executemany(cmd, vals)
    db.rw_conn.commit()
    cur.close()


    print("[ ", time.time() - start_ts, "s ] added articles + feeds to db")


def track():
    #sources, feeds, contents = loadFeeds()
    articles, contents = loadFeeds()

    add_to_db(articles, contents)

    # need to add to database :(

# check for news every 5mins
def start_chron():
    print("started chron")
    # run tracker chron ever 5mins
    def f():
        while True:
            try:
                track()
                manage_cache()
            except Exception as e:
                print(e)
                sys.exit(1)
            time.sleep(5 * 60)

    # start tracking 45 seconds from start
    t = threading.Timer(30, f)
    t.start()

    # Sets an alarm in 10 seconds
    # If uncaught will terminate your process.
    signal.alarm(60 * 60 * 6) 
    return t


# run for 300 cycles then die so that cache doesn't get too big
if __name__ == "__main__":
    start_chron()

