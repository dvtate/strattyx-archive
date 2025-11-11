# News Manager

Track and aggregate news feeds from a variety of sources for use and analysis.


# Classification
## Publishers
### Categories
Used to describe publishers
- staterun: national news company run by government (ie - Aljazeera, RT)
- rightwing,leftwing,neutral: political bias (US perspective, western sources)
- neutral: intentionally avoids perspective politics (ie - npr)
- american,quatari,british,etc.: home-nation
- ccp: chinese-sate-run
- magazine, tv, web: primary/original medium
- western: published in western country with western perspective
- business: business focused news
- global: news sources with a primarily global audience (ie- bbc, cnn)
- nerd: marketed for people with technical background (ie - LTT, pcgamer, popular science, etc.)

### Quality
quality: how biased is this site
- 10 - ideal
- 8 - good, maybe slight bias
- 6 - biased, flawed
- 4 - news source presents manufactured reality (ie- pushing agenda)
    + bad for analysis but can be useful (ie- globaltimes is CCP mouthpiece)
- 2 - comically fake news (ie- the onion) (why would we track this?)
- 0 - non-comical fake news (ie- pushing conspiracy theories)


## Feeds
### Topics
These are used to categorize articles
- world: news company talking about countries/regions outside of home area
- continent/country: focused on specific nation/continent
    - africa, asia, middleeast, europe, americas, latinamerica, pacific
    - us, china, uk, russia,
- latest: all articles from given source
- top: popular articles from given source
- business: company/stock market info
- entrepreneurship: startups and stuff
- economy: stock market stuff
- macroeconomy: trade agreements, sanctions, trade wars, etc.
- microeconomy: personal finance news/advice ?useful
- green, environment, climate: different words for environment/green tech news
- energy: energy industry (often green tech focused)
- sport: sports news ?useful
- tech: tech news
- politics: politics
- auto: cars and automobile news
- travel: travel news
- media: popular media
    - entertainment: mostly tv + film
    - books: books & book reviews ?useful
    - music: ?useful
    - movies: ?useful
    - tv: ?useful
    - arts: ?useful
- science: science news
    - space: space news
- celebrity: life of rich and famous
- advertising: ?useful


# API Endpoints

### **GET** `/filter`

#### Params
- In general separation w/:
    - commas == or
    - queries == and

- source: any combination of news sources from sources.js::publishers (combined via or)
- topic: any combination of topics
- category: any combination of categories
- start date: beginning of search period
- end date: end of search period (NOW() if omitted)
- mentions: fuzzywuzzy keyword matching
    - mentions one of given comma separated words in field text
    - ie: ?mentions_title=canada,us,mexico
    - mentions_keywords:
    - mentions_title:
    - mentions_summary:
    - mentions_text:
- match: regex match
    - match_keywords:
    - match_title:
    - match_summary:
    - match_text:
- pagination:
    - offset: default is 0, add count * n for pagination
    - count: default is 500
- include_summary: include articles summaries in the output

# Database
feeds and articles in separate tables as some feeds will reference same articles. NOTE: ts is in epoch seconds from utc (time.time()).
### Table feeds

article id | feed url | datetime
--|--|--
1234 | http://rss.feed/rss | 123456789

```sql
CREATE TABLE feeds (
    articleId BIGINT UNSIGNED NOT NULL REFERENCES articles,
    feed VARCHAR(50) NOT NULL,
    ts BIGINT UNSIGNED NOT NULL -- when article was added to db
);
```

### Table articles

id  | ts | link | title | summary |
--|--|----|----|--
1234 | 121324213421 | http://rss.com/article/1 | Florida man saves the day | fasadf as an fa dsnkfsaf ajkd nsajn

```sql
CREATE TABLE articles (
    articleId BIGINT UNSIGNED UNIQUE NOT NULL  AUTO_INCREMENT PRIMARY KEY,
    ts BIGINT UNSIGNED NOT NULL, -- when article was published
    link VARCHAR(191) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    keywords TEXT(1024),
    summary TEXT(15000)
);
```
