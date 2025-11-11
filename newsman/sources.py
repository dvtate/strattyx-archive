import sys
from functools import reduce

'''
sources to add:
https://docs.google.com/document/d/10fgnOXIXIffQuelAABrd6t7C0d7omS-qNFkgvrAWEVI/edit?usp=sharing
'''

## News Providers
# We can describe the news source as well

publishers = {

    # publisher slug (short, no spaces)
    "nytimes" : {
        # describe publisher
        "categories": ("american", "paper", "western", ),
        # quality rating, see README.md
        "quality": 10,
        # publisher formal name
        "name" : "The New York Times"

    }, "cnn" : {
        "categories": ("american", "tv", "global", "western" ),
        "quality": 10,
        "name" : "CNN"
    }, "fox" : {
        "categories": ("american", "tv", "rightwing", "western", ),
        "quality": 8,
        "name": "Fox News"
    }, "huffpo" : {
        "categories": ("leftwing", "american", "web", "western", ),
        "quality": 8,
        "name": "HuffPost",
    }, "bbc" : {
        "categories": ("western", "global", "british", "tv",),
        "quality": 10,
        "name": "BBC"
    }, "aljazeera" : {
        "categories": ("qatari", "middleeastern", "tv", "global", "staterun", ),
        "quality": 8,
        "name": "Al Jazeera English"
    }, "rt" : {
        "categories": ("staterun", "russian", "tv", "global", ),
        "quality": 6,
        "name": "RT"
    }, "time" : {
        "categories": ("western", "magazine", "american", ),
        "quality": 10,
        "name": "Time",
    }, "globaltimes" : {
        "categories": ("ccp", "staterun", "chinese",),
        "quality": 4,
        "name": "The Global Times",
    }, "wsj" : {
        "categories": ("paper", "american", "western", ),
        "quality": 10,
        "name": "The Wall Street Journal"
    }, "washingtonpost" : {
        "categories": ("paper", "american", "western", ),
        "quality": 10,
        "name": "The Washington Post"
    }, "economist" : {
        "categories": ("magazine", "global", "british", "western", ),
        "quality": 10,
        "name": "The Economist"
    }, "techcrunch" : {
        "categories": ("web", ),
        "quality": 10,
        "name": "TechCrunch",
    }, "cnbc" : {
        "categories" : ("tv", "american", "business"),
        "quality": 10,
        "name": "CNBC"
    }, "gizmodo" : {
        "categories" : ("web", "nerd", ),
        "quality" : 10,
        "name": "Gizmodo"
    }, "reuters" : { # non-commercial clause :(
        "categories": ("global", "british", "western", ),
        "quality": 10,
        "name": "Reuters"
    }, "fortune" : {
        "categories" : ("american", "magazine", "global", "business"),
        "quality": 10,
        "name": "fortune"
    }, "coincenter" : {
        "categories" : ("american", "web", "crypto"),
        "quality": 10,
        "name": "Coin Center"
    }, "coindesk" : {
        "categories" : ("american", "web", "crypto"),
        "quality": 10,
        "name": "CoinDesk"
    # need to use their api, rss links lead to their website which can't be scraped
    }, "cryptopanic" : {
        "categories" : ("american", "web", "crypto"),
        "quality": 10,
        "name": "CryptoPanic"
    }, "seekinglapha" : {
        "categories" : ("american", "business"),
        "quality": 10,
        "name": "Seeking Alpha"
    }, "timesofindia" : {
        "categories" : ("indian", "global"),
        "quality": 10,
        "name": "The Times Of India"
    }, "economictimesofindia" : {
        "categories" : ("indian", "global", "business"),
        "quality": 10,
        "name": "The Economic Times Of India"
    }, "msn" : {
        "categories" : ("global", "business", "american"),
        "quality": 10,
        "name": "MSN"
    }, "pcgamer" : {
        "categories" : ("web", "nerd", "british"),
        "quality": 10,
        "name": "PC Gamer"
    }, "theverge" : {
        "categories": ("american", "web", ),
        "quality": 10,
        "name": "The Verge"
    }, "forbes" : {
        "categories": ("global", "business", "american", ),
        "quality": 10,
        "name": "Forbes"
    }, "theatlantic" : {
        "categories": ("american", "western", ),
        "quality": 10,
        "name": "The Atlantic"
    }, "mashable" : {
        "categories": ("global", "web", ),
        "quality": 10,
        "name": "Mashable"
    }, "foxbusiness" : {
        "categories": ("american", "western", "business", ),
        "quality": 10,
        "name": "Fox Business"
    # for whatever reason softpedia has us ip banned?
    }, "softpedia" : {
        "categories": ("nerd", "neutral", "Romania" ),
        "quality": 10,
        "name": "Softpedia"
    }, "politico" : {
        "categories": ("web", "uk", "neutral", "global", ),
        "quality": 10,
        "name": "POLITICO"
    }, "marketwatch" : {
        "categories": ("web", "business", ),
        "quality": 10,
        "name": "MarketWatch"
    }, "thenewyorker" : {
        "categories": ("american", "western", ),
        "quality": 10,
        "name": "The New Yorker"
    }, "latimes" : {
        "categories": ("american", "western", ),
        "quality": 10,
        "name": "L.A. Times"
    }, "scmp" : {
        "categories": ("chinese", "cantonese", "web", ),
        "quality": 10,
        "name": "South China Morning Post"
    }, "msnbc" : {
        "categories": ("american", "television", "western", ),
        "quality": 10,
        "name": "MSNBC"
    }, "engadget" : {
        "categories": ("nerd", "american", ),
        "quality": 10,
        "name": "engadget"
    }, "qz" : {
        "categories": ("american", "global", ),
        "quality": 10,
        "name": "Quartz"
    }


}

# would be funny to add but probably bad idea
# https://www.theonion.com/rss


# use these to scrape for news
# feeds come with topics, add them here too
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
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Africa.xml",
        "topics": ("world", "africa", ),
        "lang": "en",
        "publisher": "nytimes"
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Americas.xml",
        "topics": ("world", "americas", ),
        "lang": "en",
        "publisher": "nytimes"
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/AsiaPacific.xml",
        "topics": ("world", "asia", "asiapacific", "pacific", ),
        "lang": "en",
        "publisher": "nytimes"
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Europe.xml",
        "topics": ("world", "europe", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/MiddleEast.xml",
        "topics": ("world", "asia", "middleeast", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/US.xml",
        "topics": ("us", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml",
        "topics": ("us", "politics", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml",
        "topics": ("business", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/EnergyEnvironment.xml",
        "topics": ("business", "energy", "environment", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/SmallBusiness.xml",
        "topics": ("business", "entrepreneurship", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Economy.xml",
        "topics": ("economy", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Dealbook.xml",
        "topics": ("macroeconomy", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/MediaandAdvertising.xml",
        "topics": ("media", "advertising", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/YourMoney.xml",
        "topics": ("microeconomy", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml",
        "topics": ("tech", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Sports.xml",
        "topics": ("sport", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Science.xml",
        "topics": ("science", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Climate.xml",
        "topics": ("green", "environment", "climate", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Space.xml",
        "topics": ("science", "space", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Arts.xml",
        "topics": ("media", "arts", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Television.xml",
        "topics": ("media", "entertainment", "tv", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Movies.xml",
        "topics": ("media", "entertainment", "movies", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Music.xml",
        "topics": ("media", "entertainment", "music", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Books.xml",
        "topics": ("media", "book", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Travel.xml",
        "topics": ("travel", ),
        "lang": "en",
        "publisher": "nytimes",
    },  {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/Automobiles.xml",
        "topics": ("auto", ),
        "lang": "en",
        "publisher": "nytimes",
    }, {
        "feed": "https://rss.nytimes.com/services/xml/rss/nyt/MostViewed.xml",
        "topics": ("top", ),
        "lang": "en",
        "publisher": "nytimes",
    },

    # cnn
    {
        "feed": "http://rss.cnn.com/rss/cnn_topstories.rss",
        "topics": ("top", ),
        "lang": "en",
        "publisher": "cnn",
    }, {
        "feed": "http://rss.cnn.com/rss/cnn_world.rss",
        "topics": ("world", ),
        "lang": "en",
        "publisher": "cnn",
    }, {
        "feed": "http://rss.cnn.com/rss/cnn_us.rss",
        "topics": ("us", ),
        "lang": "en",
        "publisher": "cnn",
    }, {
        "feed": "http://rss.cnn.com/rss/money_latest.rss",
        "topics": ("business", "economy",),
        "lang": "en",
        "publisher": "cnn",
    }, {
        "feed": "http://rss.cnn.com/rss/cnn_allpolitics.rss",
        "topics": ("politics", ),
        "lang": "en",
        "publisher": "cnn",
    }, {
        "feed": "http://rss.cnn.com/rss/cnn_tech.rss",
        "topics": ("tech", ),
        "lang": "en",
        "publisher": "cnn",
    }, {
        "feed": "http://rss.cnn.com/rss/cnn_showbiz.rss",
        "topics": ("media", "entertainment",),
        "lang": "en",
        "publisher": "cnn",
    }, {
        "feed": "http://rss.cnn.com/rss/cnn_travel.rss",
        "topics": ("travel", ),
        "lang": "en",
        "publisher": "cnn",
    }, {
        "feed": "http://rss.cnn.com/rss/cnn_latest.rss",
        "topics": ("latest", ),
        "lang": "en",
        "publisher": "cnn",
    },

    # globaltimes
    {
        "feed": "http://www.globaltimes.cn/rss/outbrain.xml",
        "topics": ("china", ),
        "lang": "en",
        "publisher": "globaltimes",
    },

    # rt
    {
        "feed": "https://www.rt.com/rss/",
        "topics": ("latest", ),
        "lang": "en",
        "publisher": "rt",
    }, {
        "feed": "https://www.rt.com/rss/news/",
        "topics": ("latest", ),
        "lang": "en",
        "publisher": "rt",
    }, {
        "feed": "https://www.rt.com/rss/usa/",
        "topics": ("us",),
        "lang": "en",
        "publisher": "rt",
    }, {
        "feed": "https://www.rt.com/rss/uk/",
        "topics": ("uk",),
        "lang": "en",
        "publisher": "rt",
    }, {
        "feed": "https://www.rt.com/rss/sport/",
        "topics": ("sport",),
        "lang": "en",
        "publisher": "rt",
    }, {
        "feed": "https://www.rt.com/rss/russia/",
        "topics": ("russia", ),
        "lang": "en",
        "publisher": "rt",
    }, {
        "feed": "https://www.rt.com/rss/business/",
        "topics": ("business", "economy", ),
        "lang": "en",
        "publisher": "rt",
    },

    # foxnews
    {
        "feed": "https://feeds.foxnews.com/foxnews/latest",
        "topics": ("latest", ),
        "lang": "en",
        "publisher": "fox",
    }, {
        "feed": "https://feeds.foxnews.com/foxnews/most-popular",
        "topics": ("top", ),
        "lang": "en",
        "publisher": "fox",
    }, {
        "feed": "https://feeds.foxnews.com/foxnews/entertainment",
        "topics": ("media", "entertainment", ),
        "lang": "en",
        "publisher": "fox",
    }, {
        "feed": "https://feeds.foxnews.com/foxnews/politics",
        "topics": ("politics", ),
        "lang": "en",
        "publisher": "fox",
    }, {
        "feed": "https://feeds.foxnews.com/foxnews/science",
        "topics": ("science", ),
        "lang": "en",
        "publisher": "fox",
    }, {
        "feed": "https://feeds.foxnews.com/foxnews/sports",
        "topics": ("sport", ),
        "lang": "en",
        "publisher": "fox",
    }, {
        "feed": "https://feeds.foxnews.com/foxnews/tech",
        "topics": ("tech", ),
        "lang": "en",
        "publisher": "fox",
    }, {
        "feed": "https://feeds.foxnews.com/foxnews/internal/travel/mixed",
        "topics": ("travel", ),
        "lang": "en",
        "publisher": "fox",
    }, {
        "feed": "https://feeds.foxnews.com/foxnews/national",
        "topics": ("us", ),
        "lang": "en",
        "publisher": "fox",
    }, {
        "feed": "https://feeds.foxnews.com/foxnews/world",
        "topics": ("world", ),
        "lang": "en",
        "publisher": "fox",
    },

    # huffington post
    {
        "feed": "https://www.huffpost.com/section/business/feed",
        "topics": ("business", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/green/feed",
        "topics": ("green", "environment", "climate", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/money/feed",
        "topics": ("microeconomy", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/science/feed",
        "topics": ("science", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/tv/feed",
        "topics": ("media", "entertainment", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/travel/feed",
        "topics": ("travel", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/celebrity/feed",
        "topics": ("celebrity", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/politics/feed",
        "topics": ("politics", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/sports/feed",
        "topics": ("sport", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/technology/feed",
        "topics": ("tech", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/us-news/feed",
        "topics": ("us", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/books/feed",
        "topics": ("media", "book", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/world-news/feed",
        "topics": ("world", ),
        "lang": "en",
        "publisher": "huffpo",
    }, {
        "feed": "https://www.huffpost.com/section/technology/feed",
        "topics": ("tech", ),
        "lang": "en",
        "publisher": "huffpo",
    },

    {
        "feed": "http://feeds.bbci.co.uk/news/system/latest_published_content/rss.xml",
        "topics": ("latest", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/world/rss.xml",
        "topics": ("world", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/uk/rss.xml",
        "topics": ("uk", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/business/rss.xml",
        "topics": ("business", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/politics/rss.xml",
        "topics": ("politics", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/science_and_environment/rss.xml",
        "topics": ("science", "environment", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/technology/rss.xml",
        "topics": ("tech", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml",
        "topics": ("media", "entertainment", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/world/africa/rss.xml",
        "topics": ("world", "africa", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/world/asia/rss.xml",
        "topics": ("world", "asia", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/world/europe/rss.xml",
        "topics": ("world", "europe", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/world/latin_america/rss.xml",
        "topics": ("world", "americas", "latinamerica", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/world/middle_east/rss.xml",
        "topics": ("world", "middleeast", ),
        "lang": "en",
        "publisher": "bbc",
    }, {
        "feed": "http://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml",
        "topics": ("world", "americas", ),
        "lang": "en",
        "publisher": "bbc",
    },

    {
        "feed": "https://www.aljazeera.com/xml/rss/all.xml",
        "topics": ("latest", ),
        "lang": "en",
        "publisher": "aljazeera",
    },

    # TechCrunch
    {
        "feed": "http://feeds.feedburner.com/crunchgear",
        "topics": ("tech", ),
        "lang": "en",
        "publisher": "techcrunch",
    }, {
        "feed": "http://feeds.feedburner.com/TechCrunch/greentech",
        "topics": ("tech", "green", ),
        "lang": "en",
        "publisher": "techcrunch",
    }, {
        "feed": "http://feeds.feedburner.com/TechCrunch/",
        "topics": ("latest", ),
        "lang": "en",
        "publisher": "techcrunch",
    },

    {
        "feed": "https://feeds.a.dj.com/rss/WSJcomUSBusiness.xml",
        "topics": ("business", "us", ),
        "lang": "en",
        "publisher": "wsj"
    }, {
        "feed": "https://feeds.a.dj.com/rss/RSSWorldNews.xml",
        "topics": ("world", ),
        "lang": "en",
        "publisher": "wsj"
    }, {
        "feed": "https://feeds.a.dj.com/rss/RSSMarketsMain.xml",
        "topics": ("economy", ),
        "lang": "en",
        "publisher": "wsj"
    }, {
        "feed": "https://feeds.a.dj.com/rss/RSSWSJD.xml",
        "topics": ("tech", ),
        "lang": "en",
        "publisher": "wsj"
    },

    {
        "feed": "http://feeds.washingtonpost.com/rss/politics",
        "topics": ("politics", ),
        "lang": "en",
        "publisher": "washingtonpost"
    }, {
        "feed": "http://feeds.washingtonpost.com/rss/sports",
        "topics": ("sport", ),
        "lang": "en",
        "publisher": "washingtonpost"
    }, {
        "feed": "http://feeds.washingtonpost.com/rss/national",
        "topics": ("us", ),
        "lang": "en",
        "publisher": "washingtonpost"
    }, {
        "feed": "http://feeds.washingtonpost.com/rss/world",
        "topics": ("world", ),
        "lang": "en",
        "publisher": "washingtonpost"
    }, {
        "feed": "http://feeds.washingtonpost.com/rss/business",
        "topics": ("business", ),
        "lang": "en",
        "publisher": "washingtonpost"
    }, {
        "feed": "http://feeds.washingtonpost.com/rss/entertainment",
        "topics": ("entertainment", ),
        "lang": "en",
        "publisher": "washingtonpost"
    },

    {
        "feed": "https://www.economist.com/britain/rss.xml",
        "topics": ("uk", ),
        "lang": "en",
        "publisher": "economist",
    }, {
        "feed": "https://www.economist.com/europe/rss.xml",
        "topics": ("world", "europe", ),
        "lang": "en",
        "publisher": "economist",
    }, {
        "feed": "https://www.economist.com/united-states/rss.xml",
        "topics": ("us", ),
        "lang": "en",
        "publisher": "economist",
    }, {
        "feed": "https://www.economist.com/the-americas/rss.xml",
        "topics": ("world", "americas", ),
        "lang": "en",
        "publisher": "economist",
    }, {
        "feed": "https://www.economist.com/asia/rss.xml",
        "topics": ("world", "asia", ),
        "lang": "en",
        "publisher": "economist",
    }, {
        "feed": "https://www.economist.com/china/rss.xml",
        "topics": ("china", ),
        "lang": "en",
        "publisher": "economist",
    }, {
        "feed": "https://www.economist.com/international/rss.xml",
        "topics": ("world", ),
        "lang": "en",
        "publisher": "economist",
    }, {
        "feed": "https://www.economist.com/business/rss.xml",
        "topics": ("business", ),
        "lang": "en",
        "publisher": "economist",
    }, {
        "feed": "https://www.economist.com/science-and-technology/rss.xml",
        "topics": ("science", ),
        "lang": "en",
        "publisher": "economist",
    },

    {
        "feed": "http://feeds.feedburner.com/timeblogs/swampland",
        "topics": ("politics", ),
        "lang": "en",
        "publisher": "time",
    }, {
        "feed": "http://feeds.feedburner.com/timeblogs/nerd_world",
        "topics": ("tech", ),
        "lang": "en",
        "publisher": "time",
    }, {
        "feed": "http://feeds2.feedburner.com/time/scienceandhealth",
        "topics": ("science", ),
        "lang": "en",
        "publisher": "time"
    }, {
        "feed": "http://feeds2.feedburner.com/time/world",
        "topics": ("world", ),
        "lang": "en",
        "publisher": "time"
    }, {
        "feed": "http://feeds2.feedburner.com/time/scienceandhealth",
        "topics": ("science", ),
        "lang": "en",
        "publisher": "time"
    }, {
        "feed" : "https://www.cnbc.com/id/100003114/device/rss/rss.html",
        "topics" : ("top", ),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/100727362/device/rss/rss.html",
        "topics" : ("world", "business", "economy"),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/15837362/device/rss/rss.html",
        "topics" : ("us", "business"),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/19832390/device/rss/rss.html",
        "topics" : ("asia", "business"),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/19794221/device/rss/rss.html",
        "topics" : ("europe", "business"),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/10001147/device/rss/rss.html",
        "topics" : ("business", ),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/15839135/device/rss/rss.html",
        "topics" : ("business", ),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/20910258/device/rss/rss.html",
        "topics" : ("economy", "macroeconomy"),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/19854910/device/rss/rss.html",
        "topics" : ("tech", ),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "http://feeds.reuters.com/politics",
        "topics" : ("politics",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/reuters/scienceNews",
        "topics" : ("science",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/reuters/technologyNews",
        "topics" : ("tech",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/reuters/topNews",
        "topics" : ("top",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/Reuters/domesticNews",
        "topics" : ("us",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "https://www.cnbc.com/id/10000113/device/rss/rss.html",
        "topics" : ("politics", ),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/19854910/device/rss/rss.html",
        "topics" : ("tech",),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/10000101/device/rss/rss.html",
        "topics" : ("auto",),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/19836768/device/rss/rss.html",
        "topics" : ("energy",),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/10000110/device/rss/rss.html",
        "topics" : ("media",),
        "lang" : "en",
        "publisher" : "cnbc",
    }, {
        "feed" : "https://www.cnbc.com/id/10000739/device/rss/rss.html",
        "topics" : ("travel",),
        "lang" : "en",
        "publisher" : "cnbc",
    },

    {
        "feed" : "https://gizmodo.com/rss",
        "topics" : ("tech", ),
        "lang" : "en",
        "publisher" : "gizmodo"
    },

    {
        "feed" : "http://feeds.reuters.com/reuters/businessNews",
        "topics" : ("economy", ),
        "lang": "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/companyNews",
        "topics" : ("business", ),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/environment",
        "topics" : ("environment",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/reuters/entertainment",
        "topics" : ("media", "entertainment"),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/politics",
        "topics" : ("politics",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/reuters/scienceNews",
        "topics" : ("science",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/reuters/technologyNews",
        "topics" : ("tech",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/reuters/topNews",
        "topics" : ("top",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/Reuters/domesticNews",
        "topics" : ("us",),
        "lang" : "en",
        "publisher" : "reuters"
    }, {
        "feed" : "http://feeds.reuters.com/Reuters/worldNews",
        "topics" : ("world",),
        "lang" : "en",
        "publisher" : "reuters"
    },

    {
        "feed" : "https://fortune.com/feed/",
        "topics" : ("business", "economy", "latest"),
        "lang" : "en",
        "publisher" : "fortune"
    }, {
        "feed" : "https://coincenter.org/rss/feed.xml",
        "topics" : ("business", "crypto", "latest"),
        "lang" : "en",
        "publisher" : "coincenter"
    }, {
        "feed" : "http://feeds.feedburner.com/CoinDesk",
        "topics" : ("business", "crypto", "latest"),
        "lang" : "en",
        "publisher" : "coindesk"
    },{

    # need to use their api, rss links lead to their website which can't be scraped
    #     "feed" : "https://cryptopanic.com/news/rss/",
    #     "topics" : ("business", "crypto", "latest"),
    #     "lang" : "en",
    #     "publisher" : "cryptopanic"
    # },{
        "feed" : "https://seekingalpha.com/feed.xml",
        "topics" : ("economy",),
        "lang" : "en",
        "publisher" : "seekingalpha"
    },{
        "feed" : "https://seekingalpha.com/market_currents.xml",
        "topics" : ("latest",),
        "lang" : "en",
        "publisher" : "seekingalpha"
    },{
        "feed" : "https://seekingalpha.com/listing/most-popular-articles.xml",
        "topics" : ("top",),
        "lang" : "en",
        "publisher" : "seekingalpha"
    },{
        "feed" : "https://seekingalpha.com/tag/india.xml",
        "topics" : ("india",),
        "lang" : "en",
        "publisher" : "seekingalpha"
    },{
        "feed" : "https://seekingalpha.com/tag/israel.xml",
        "topics" : ("israel",),
        "lang" : "en",
        "publisher" : "seekingalpha"
    },{
        "feed" : "https://seekingalpha.com/tag/japan.xml",
        "topics" : ("japan",),
        "lang" : "en",
        "publisher" : "seekingalpha"
    },{
        "feed" : "https://seekingalpha.com/sector/financial.xml",
        "topics" : ("business", "economy"),
        "lang" : "en",
        "publisher" : "seekingalpha"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeedstopstories.cms",
        "topics" : ("top",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/1221656.cms",
        "topics" : ("latest",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms",
        "topics" : ("india",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/296589292.cms",
        "topics" : ("world",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/1898055.cms",
        "topics" : ("business",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/5880659.cms",
        "topics" : ("tech",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/5880659.cms",
        "topics" : ("us",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/30359534.cms",
        "topics" : ("pakistan",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/3907412.cms",
        "topics" : ("asia",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/2177298.cms",
        "topics" : ("uk",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/1898184.cms",
        "topics" : ("china",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://timesofindia.indiatimes.com/rssfeeds/1898272.cms",
        "topics" : ("middleeast",),
        "lang" : "en",
        "publisher" : "timesofindia"
    },{
        "feed" : "https://economictimes.indiatimes.com/rssfeedstopstories.cms",
        "topics" : ("top",),
        "lang" : "en",
        "publisher" : "economictimesofindia"
    },{
        "feed" : "https://economictimes.indiatimes.com/news/rssfeeds/1715249553.cms",
        "topics" : ("latest",),
        "lang" : "en",
        "publisher" : "economictimesofindia"
    },{
        "feed" : "https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms",
        "topics" : ("tech",),
        "lang" : "en",
        "publisher" : "economictimesofindia"
    },{
        "feed" : "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms",
        "topics" : ("business", "economy"),
        "lang" : "en",
        "publisher" : "economictimesofindia"
    },{
        "feed" : "https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms",
        "topics" : ("business", "economy"),
        "lang" : "en",
        "publisher" : "economictimesofindia"
    },{
        "feed" : "https://economictimes.indiatimes.com/news/politics-and-nation/rssfeeds/1052732854.cms",
        "topics" : ("politics",),
        "lang" : "en",
        "publisher" : "economictimesofindia"
    },{
        "feed" : "https://economictimes.indiatimes.com/news/science/rssfeeds/39872847.cms",
        "topics" : ("science",),
        "lang" : "en",
        "publisher" : "economictimesofindia"
    },{
        "feed" : "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms",
        "topics" : ("economy",),
        "lang" : "en",
        "publisher" : "economictimesofindia"
    },{
        "feed" : "http://articles.moneycentral.msn.com/Feeds/RSS/latestrss.aspx",
        "topics" : ("latest",),
        "lang" : "en",
        "publisher" : "msn"
    },{
        "feed" : "https://www.pcgamer.com/rss/",
        "topics" : ("latest",),
        "lang" : "en",
        "publisher" : "pcgamer"
    },{
        "feed" : "https://www.theverge.com/rss/front-page/index.xml",
        "topics" : ("latest",),
        "lang" : "en",
        "publisher" : "theverge"
    },{
        "feed" : "https://www.forbes.com/entrepreneurs/feed2/",
        "topics" : ("latest", "business",),
        "lang" : "en",
        "publisher" : "forbes"
    },{
        "feed" : "https://www.theatlantic.com/feed/all/",
        "topics" : ("latest",),
        "lang" : "en",
        "publisher" : "theatlantic"
    },{
        "feed" : "https://www.theatlantic.com/feed/channel/politics/",
        "topics" : ("politics",),
        "lang" : "en",
        "publisher" : "theatlantic"
    },{
        "feed" : "https://www.theatlantic.com/feed/channel/business/",
        "topics" : ("business",),
        "lang" : "en",
        "publisher" : "theatlantic"
    },{
        "feed" : "https://www.theatlantic.com/feed/channel/international/",
        "topics" : ("world",),
        "lang" : "en",
        "publisher" : "theatlantic"
    },{
        "feed" : "https://www.theatlantic.com/feed/channel/technology/",
        "topics" : ("tech",),
        "lang" : "en",
        "publisher" : "theatlantic"
    },{
        "feed" : "https://www.theatlantic.com/feed/channel/national/",
        "topics" : ("us",),
        "lang" : "en",
        "publisher" : "theatlantic"
    },{
        "feed" : "https://www.theatlantic.com/feed/channel/science/",
        "topics" : ("science",),
        "lang" : "en",
        "publisher" : "theatlantic"
    },{
        "feed" : "https://www.theatlantic.com/feed/best-of/",
        "topics" : ("top",),
        "lang" : "en",
        "publisher" : "theatlantic"
    },{
        "feed" : "http://feeds.mashable.com/Mashable",
        "topics" : ("latest", "tech"),
        "lang" : "en",
        "publisher" : "mashable"
    },{
        "feed" : "http://feeds.foxbusiness.com/foxbusiness/latest",
        "topics" : ("latest", "business", "macroeconomy", "microeconomy"),
        "lang" : "en",
        "publisher" : "foxbusiness"
    },{
        "feed" : "https://news.softpedia.com/newsRSS/Global-0.xml",
        "topics" : ("latest", "tech", ),
        "lang" : "en",
        "publisher" : "softpedia"
    },{
        "feed" : "https://www.politico.com/rss/economy.xml",
        "topics" : ("economy", "macroeconomy" ),
        "lang" : "en",
        "publisher" : "politico"
    },{
        "feed" : "https://www.politico.com/rss/politics08.xml",
        "topics" : ("politics", ),
        "lang" : "en",
        "publisher" : "politico"
    },{
        "feed" : "http://feeds.marketwatch.com/marketwatch/topstories/",
        "topics" : ("top", ),
        "lang" : "en",
        "publisher" : "marketwatch"
    },{
        "feed" : "http://feeds.marketwatch.com/marketwatch/realtimeheadlines/",
        "topics" : ("latest", ),
        "lang" : "en",
        "publisher" : "marketwatch"
    },{
        "feed" : "http://feeds.marketwatch.com/marketwatch/pf/",
        "topics" : ("microeconomy", ),
        "lang" : "en",
        "publisher" : "marketwatch"
    },{
        "feed" : "http://feeds.marketwatch.com/marketwatch/StockstoWatch/",
        "topics" : ("economy", ),
        "lang" : "en",
        "publisher" : "marketwatch"
    },{
        "feed" : "https://www.newyorker.com/feed/news",
        "topics" : ("latest", ),
        "lang" : "en",
        "publisher" : "thenewyorker"
    },{
        "feed" : "https://www.newyorker.com/feed/tech",
        "topics" : ("tech", "science" ),
        "lang" : "en",
        "publisher" : "thenewyorker"
    },{
        "feed" : "https://www.latimes.com/business/rss2.0.xml#nt=1col-7030col1",
        "topics" : ("business", ),
        "lang" : "en",
        "publisher" : "latimes"
    },{
        "feed" : "https://www.latimes.com/business/technology/rss2.0.xml#nt=1col-7030col1",
        "topics" : ("tech", ),
        "lang" : "en",
        "publisher" : "latimes"
    },{
        "feed" : "https://www.latimes.com/politics/rss2.0.xml#nt=1col-7030col1",
        "topics" : ("politics", ),
        "lang" : "en",
        "publisher" : "latimes"
    },{
        "feed" : "https://www.latimes.com/science/rss2.0.xml#nt=1col-7030col1",
        "topics" : ("science", ),
        "lang" : "en",
        "publisher" : "latimes"
    },{
        "feed" : "https://latimes.com/world-nation/rss2.0.xml#nt=1col-7030col1",
        "topics" : ("world", ),
        "lang" : "en",
        "publisher" : "latimes"
    },{
        "feed" : "https://www.scmp.com/rss/91/feed",
        "topics" : ("latest", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/2/feed",
        "topics" : ("hongkong", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/4/feed",
        "topics" : ("china", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/3/feed",
        "topics" : ("asia", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/5/feed",
        "topics" : ("world", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/322262/feed",
        "topics" : ("us", "canada", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/322263/feed",
        "topics" : ("europe", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/322264/feed",
        "topics" : ("middleeast", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/322265/feed",
        "topics" : ("americas", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/322266/feed",
        "topics" : ("africa", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/322514/feed",
        "topics" : ("russia", "centralasia", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/92/feed",
        "topics" : ("business", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/36/feed",
        "topics" : ("tech", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "https://www.scmp.com/rss/323045/feed",
        "topics" : ("top", ),
        "lang" : "en",
        "publisher" : "scmp"
    },{
        "feed" : "http://www.msnbc.com/feeds/latest",
        "topics" : ("latest", ),
        "lang" : "en",
        "publisher" : "msnbc"
    },{
        "feed" : "https://www.engadget.com/rss.xml",
        "topics" : ("latest", ),
        "lang" : "en",
        "publisher" : "engadget"
    },{
        "feed" : "https://cms.qz.com/feed/",
        "topics" : ("latest", "world", ),
        "lang" : "en",
        "publisher" : "qz"
    },

    # {
    #     "feed" : "",
    #     "topics" : ("", ),
    #     "lang" : "en",
    #     "publisher" : ""
    # }
]


# exporting these collections so that we don't have to evaluate every time

'''
Not sure why I didn't think to use for loops or sth else to make this stuff more readable...
lack of sleep?

Either way, at least it works for now and performance doesn't seem to be an issue
'''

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

# debug verbose
if '-v' in sys.argv or '--verbose' in sys.argv:
    print("sources: \n ", 
        len(feeds), "feeds\n ",
        len(publisher_names.keys()), "publishers\n ",
        len(topics), "topics\n ",
        len(categories), "categories")