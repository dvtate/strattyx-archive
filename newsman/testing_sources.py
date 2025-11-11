
from functools import reduce


'''
 categories: about this source (ie - staterun, rightwing, neutral, global, american)
 quality: how biased is this site
    10 - ideal
    8 - good
    6 - slight bias
    4 - news source presents manufactured reality (ie- pushing agenda)
        + bad for analysis but can be useful (ie- globaltimes is CCP mouthpiece)
    2 - fake news (shouldn't be here)
 '''
publishers = {

    "nytimes" : {
        "categories": ("american", "paper", "western", ),
        "quality": 10,
    }, "cnn" : {
        "categories": ("american", "tv", "global", "western" ),
        "quality": 10,
    }, "fox" : {
        "categories": ("american", "tv", "rightwing", "western", ),
        "quality": 8,
    }, "huffpo" : {
        "categories": ("leftwing", "american", "web", "western", ),
        "quality": 8,
    }, "bbc" : {
        "categories": ("western", "global", "british", "tv",),
        "quality": 10,
    }, "aljazeera" : {
        "categories": ("middle_east", "tv", "global", "staterun", ),
        "quality": 8,
    }, "reuters" : {
        "categories": ("global", "british", "western", ),
        "quality": 10,
    }, "rt" : {
        "categories": ("staterun", "russian", "tv", "global", ),
        "quality": 6,
    }, "time" : {
        "categories": ("western", "magazine", "american", ),
        "quality": 10,
    }, "globaltimes" : {
        "categories": ("ccp", "staterun", "chinese",),
        "quality": 4,
    }, "wsj" : {
        "categories": ("paper", "american", "western", ),
        "quality": 10,
    }, "washingtonpost" : {
        "categories": ("paper", "american", "western", ),
        "quality": 10,
    }, "economist" : {
        "categories": ("magazine", "global", "british", "western", ),
        "quality": 10,
    }, "techcrunch" : {
        "categories": ("web", ),
        "quality": 10
    },


    "gizmodo" : {
        "categories" : ("web", "nerd", ),
        "quality" : 10,
    },

    "pcgamer" : {
        "categories" : ("web", "nerd", ),
        "quality" : 10,
    },

    "theverge" : {
        "categories": ("american", "web", ),
        "quality": 10,
    },

    # to add: nbc, cbs, msnbc, cnbc, etc. + more from list
};


'''
"categories":
- world: news company talking about countries/regions outside of home area
- continent/country: focused on specific nation/continent
    - africa, asia, middleeast, europe, americas, latinamerica
    - us, china, uk, russia,
- latest: all articles from given source
- top: popular articles from given source
- business: company/stock market info
- entrepreneurship: startups and stuff
- economy: stock market stuff
- macroeconomy: trade agreements, sanctions, trade wars, etc.
- microeconomy: personal finance news/advice
- green, environment, climate: different words for environment/green tech news
- energy: energy industry (often green tech focused)
- sport: sports news
- tech: tech news
- politics: politics
- auto: cars and automobile news
- travel: travel news
- media: popular media
    - entertainment: mostly tv + film
    - books: books & book reviews ?useful
    - Music: ?useful
    - movies: ?useful
    - tv: ?useful
    - arts: ?useful
- science: science news
- celebrity: life of rich and famous
'''

# would be funny to add but probably bad idea
# https://www.theonion.com/rss

sources = [
    # nyt
    {
        # source for RSS feed
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/World.xml",
        # topics covered in rss feed (ie- sports, economy, )
        "topics": ("world", ),
        # feed langauge
        "lang": "en",
        # news organization who posts to feed
        "publisher": "nytimes"
    }, 

    # globaltimes
    {
        "feed": "http://www.globaltimes.cn/rss/outbrain.xml",
        "topics": ("china", ),
        "lang": "en",
        "publisher": "globaltimes",
    },

];




# storing some data on sources in a different way so that we don't have to evaluate every time

# list of feed urls for tracking
feeds = tuple(map(lambda f: f["feed"], sources))

# { "pub id": "pub name" }
publisher_names = dict(map(lambda p: (p, publishers[p]["name"]), publishers))

# dict containing lists of feeds for each publisher
publisher_feeds = dict(zip(
    (s for s in publishers),
    map(lambda p: list(map(
        lambda f: f["feed"],
        filter(
            lambda f: f["publisher"] == p,
            sources))),
        publishers)))

# set of topics
topics = set(reduce(lambda a,b: a+b, map(lambda f: f["topics"], sources)))

# set of categories
categories = set(reduce(lambda a,b: a+b, map(lambda p: publishers[p]["categories"], publishers)))

# { "topic" : (relevant, feed, urls) }
topic_feeds = dict(zip(topics,
    map(lambda t:
        tuple(map(lambda f: f["feed"],
            filter(lambda f: t in f["topics"],
                sources))),
        topics)))

# categorized publisers
# { "category" : (relevant, publisher, names)}
category_publishers = dict(zip(categories,
    map(lambda c: tuple(filter(lambda p: c in publishers[p]["categories"], publishers)), categories)))

# categorized feeds
#  { "category": (relevant, feed, urls) }
category_feeds = dict(zip(categories,
    tuple(map(lambda c: set(reduce(lambda a,b: a+b,
        tuple(map(lambda p: publisher_feeds[p], category_publishers[c])))), categories))))

# publisher for given feed
# { "feedurl" : "publisher" }
feed_publishers = dict(map(lambda f: (f["feed"], f["publisher"]), sources))