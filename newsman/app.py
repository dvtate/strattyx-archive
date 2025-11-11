#import json
import ujson as json # C based so faster
import flask # api server
# import flaskext.mysql # mysql gets fucked up w/ multi-threading
import time # epoch
import fuzzywuzzy # fuzzy str matching
import fuzzywuzzy.process
import sys # os stuff (cmdline args)
from functools import reduce # map-reduce
import regex # regular expressions
import math
import threading

import mysql.connector

import db # mysql
import sources # feeds
import scrape # read articles
import config # http_port


# start tracking articles
import track # read articles and add to db
if "--no-chron" not in sys.argv:
    tracker_thread, executioner = track.start_chron()

# make server
app = flask.Flask(__name__)

# is one of the terms in the text
def mentions(text, terms):
    match_tolerance = 85
    m = fuzzywuzzy.process.extractOne(text, map(lambda t: t.strip(), terms.split(',')),
                                      scorer=fuzzywuzzy.fuzz.token_set_ratio)
    return m[1] > match_tolerance

# search text for the regex
def match(text, re):
    re = regex.compile(re)
    match = re.search(text)
    return match

# remove feeds not produced by given publisher
def filter_publishers(feeds, publishers):
    # feeds that satisfy requirement
    good_feeds = set(reduce(lambda a,b: a+b,
        map(lambda p: sources.publisher_feeds[p],
            publishers.split(','))))

    return filter(lambda f: f in good_feeds, feeds)

# remove feeds produced by given publishers
def filter_exc_publishers(feeds, publishers):
    # feeds that satisfy requirement
    bad_feeds = set(reduce(lambda a,b: a+b,
        map(lambda p: sources.publisher_feeds[p],
            publishers.split(','))))
    return filter(lambda f: f not in bad_feeds, feeds)

# remove feeds not produced by publishers not between scores
def filter_publisher_score(feeds, min_qs, max_qs):
    # publishers that satisfy requirement
    good_publishers = [p for p in sources.publishers.keys() if min_qs <= sources.publishers[p]['quality'] <= max_qs]
    # feeds from those publishers
    good_feeds = set(reduce(lambda a,b: a+b,
        map(lambda p: sources.publisher_feeds[p],
            good_publishers), []))
    return filter(lambda f: f in good_feeds, feeds)

# remove feeds not in given category
def filter_category(feeds, category):
    categories = category.split(',')
    good_feeds = set(reduce(lambda a,b: a+b,
        map(lambda c: sources.category_feeds[c], categories)))
    return filter(lambda f: f in good_feeds, feeds)

# remove feeds in given category
def filter_exc_category(feeds, category):
    categories = category.split(',')
    bad_feeds = set(reduce(lambda a,b: a+b,
        map(lambda c: sources.category_feeds[c], categories)))
    return filter(lambda f: f not in bad_feeds, feeds)

# remove feeds without given topic
def filter_topic(feeds, topics):
    topics = topics.split(',')
    good_feeds = set(reduce(lambda a,b: a+b,
        map(lambda t: sources.topic_feeds[t], topics)))
    return filter(lambda f: f in good_feeds, feeds)

# remove feeds with given topic
def filter_exc_topic(feeds, topics):
    topics = topics.split(',')
    bad_feeds = set(reduce(lambda a,b: a+b,
        map(lambda t: sources.topic_feeds[t], topics)))
    return filter(lambda f: f not in bad_feeds, feeds)


# publishers' display names
publishers_ret = json.dumps(sources.publisher_names)
@app.route("/publishers")
def publishers_ep(a = None, b = None):
    return publishers_ret

# list of publisher categories
categories_ret = json.dumps(tuple(set(reduce(lambda a,b: a+b,
    map(lambda p: sources.publishers[p]["categories"],
        sources.publishers.keys())))))
@app.route("/categories")
def categories_ep():
    return categories_ret

# list of feed topics
topics_ret = json.dumps(tuple(set(reduce(lambda a,b: a+b,
    map(lambda f: f["topics"], sources.sources)))))

@app.route("/topics")
def topics_ep():
    return topics_ret

# arguments we accept for filter ep
supported_query_params = { "publisher", "category", "topic", "start", "end",
    "mentions_title","mentions_text","mentions_summary","mentions_keywords",
    "match_title", "match_text", "match_summary", "match_keywords", "count", "offset",
    "min_quality", "max_quality" }

# main endpoint
@app.route("/filter")
def filter_ep():
    # define restrictions for database query

    # all feeds
    feeds = sources.feeds
    # period = last 6mins
    period = [ time.time() - 60 * 6, time.time() ]

    # check for invalid params
    for param in flask.request.args:
        if param not in supported_query_params:
            print("unknown query param: ", param)

    # filter feeds
    for param in flask.request.args:
        arg = flask.request.args.get(param)
        if param == "publisher":
            feeds = filter_publishers(feeds, arg)
        if param == "exclude_publisher":
            feeds = filter_exc_publishers(feeds, arg)
        elif param == "category":
            feeds = filter_category(feeds, arg)
        if param == "exclude_category":
            feeds = filter_exc_category(feeds, arg)
        elif param == "topic":
            feeds = filter_topic(feeds, arg)
        elif param == "exclude_topic":
            feeds = filter_exc_topic(feeds, arg)
        elif param == "start":
            period[0] = int(math.floor(float(arg)))
        elif param == "end":
            period[1] = int(math.floor(float(arg)))
        elif param == "min_quality":
            feeds = filter_publisher_score(feeds, int(arg), 10)
        elif param == "max_quality":
            feeds = filter_publisher_score(feeds, 0, int(arg))

    fs = ','.join(map(repr, tuple(feeds)))
    if (fs == ''):
        fs = 'NULL'

    # query database

    # FIXME: hot fix for "too many connections" error
    # pool will limit connections to desired amount
    # keep trying until we get a connection
    conn = None
    errs = 0
    # when all elements in queue are used up
    while not conn and errs < 800:
        try:
            # conn = flask_mysql.connect()
            conn = mysql.connector.connect(**db.mysql_connection_args)
        except Exception as e:
            errs += 1
            time.sleep(0.01 + errs * 0.004) # exp loading

    if not conn:
        return json.dumps({"errorMessage" : "failed to connect to database"}), 500

    cur = conn.cursor()
    cmd = ("SELECT articleId, feed FROM feeds WHERE ts>" + str(period[0]) + " AND ts<" + str(period[1]) + " AND feed IN (" + fs + ");")

    #print("sql cmd: ", cmd[:500])
    cur.execute(cmd)

    # remove duplicates
    articles = cur.fetchall()
    cur.close()
    article_ids = set(map(lambda a: str(a[0]), articles))
    id_feed_publishers = dict(map(lambda a: (a[0], sources.feed_publishers[a[1]]), articles))

    # get articles
    cmd = "SELECT * FROM articles WHERE articleId IN (" + (','.join(article_ids) or "NULL") + ") ORDER BY ts DESC;"
    cur = conn.cursor()
    cur.execute(cmd)
    articles = cur.fetchall()
    cur.close()
    conn.close()

    # ((id, ts, link, title, keywords, summary), )

    # filter articles
    for param in flask.request.args:
        arg = flask.request.args.get(param)
        #print(param, arg, flask.request.args.get(param));
        if param == "match_title":
            articles = filter(lambda a: match(a[3], arg), articles)

        elif param == "match_summary":
            articles = filter(lambda a: match(a[5], arg), articles)

        # need to [re]scrape article and use
        elif param == "match_text":
            content = scrape.scrape_urls(map(lambda a: a[2], articles[:1000]))
            ret = []
            for i, a in articles:
                if content[i] and content[i]["text"] and match(content[i]["text"], arg):
                    ret.append(a)
            articles = ret

        elif param == "match_keywords":
            articles = filter(lambda a: match(a[4], arg), articles)
        elif param == "mentions_keywords":
            articles = filter(lambda a: mentions(a[4], arg), articles)
        elif param == "mentions_title" or param == "title_mentions":
            articles = filter(lambda a: mentions(a[3], arg), articles)
        elif param == "mentions_summary":
            articles = filter(lambda a: mentions(a[5], arg), articles)
        elif param == "mentions_text":
            # until i find a way to restrict execution time, only check first 1k items
            content = scrape.scrape_urls(map(lambda a: a[2], articles[:1000]))
            # multiprocessing could be good here..
            keepers = tuple(map(lambda c: mentions(c["text"], arg), content))
            articles = filter(lambda ia: keepers[ia[0]], articles)

        articles = tuple(articles)

    # eval iterables
    articles = tuple(articles)

    # alternative to pageing
    offset = int(flask.request.args.get("offset")) if "offset" in flask.request.args else 0
    count = int(flask.request.args.get("count")) if "count" in flask.request.args else 500
    articles = articles[offset : (count + offset)]

    # label values
    def format_article(a):
        ret = {
            "url": a[2],
            "date": a[1],
            "title": a[3],
            "source": id_feed_publishers[a[0]],
            "keywords": a[4]
        }
        if "include_summary" in flask.request.args:
            ret["summary"] = a[5]
        return ret

    return json.dumps(map(format_article, articles))



# sometimes stops working and needs to be restarted
#  rather than fix the underlying source of the problem,
#  I'll just have server restart itself
# Note: in order for this to work server must be run with
#    forever -c python3 app.py --no-chron
#  (npm install -g forever)

# restart every 6hours
t = threading.Timer(60 * 60 * 6, sys.exit)
t.start()




if __name__ == "__main__" and "--no-api" not in sys.argv:
    app.run(host="0.0.0.0", port=config.http_port)
