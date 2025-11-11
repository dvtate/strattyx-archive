
### MVP 2




### Cross Over Condition
- Crossover is an economics term for comparing 2 values
- "when A goes **ABOVE** B": `A B >`
- "when A goes **BELOW** B": `A B <`
- hard part is getting values (see next header)

### Values
- Constant Number:
    - expression: literally any number that JSON.parse works on
- Price:
    - given stock/crypto symbol
        - maybe in future lookback period to use historic price
    - expression: `now "<symbol>" price` , where `<symbol>` is the given symbol
- Moving Average:
    - this same logic applies to all these values:

    |Name | Command| Crossover
    |------|--------| ----|
    Simple Moving Average | `av_sma` | yes
    Exponential Moving Average | `av_ema` |yes
    Double Exponential Moving Average | `av_dema` |yes
    Triple Exponential Moving Average | `av_tema` |yes
    Relative Strength Index | `av_tema` | no, likely will be separate modal

    - this applies to simle moving average, exponential moving average, double exponential moving average, and triple exponential moving average
    - given:
        - symbol: relevant equity
        - interval: resolution, (one of: ["1min", "5min", "15min", "30min", "60min", "daily", "weekly", "monthly"])
        - period: number of <interval>s used in calculation
        - command: see table (from top of screen)
    - natural language: <type> moving average for <symbol> using <period> <interval> data-points
    - expression: `<period> {"interval":<interval>,"symbol":"<symbol>", } <command>`


----
# Below this has already been Completed

----


# Basic Conditions
## Needed for MVP 1
### Twitter mentions (For both Crypto and Stocks strategies) -- done.
- `twitter_user` and `twitter_search` give [feeds](https://gitlab.com/strattyx-group/strategy-server/blob/master/cmds/language_documentation.md#data-types) containing relevant tweets
- `mentions` uses fuzzy string matching to search feeds for terms


- If **@potus** mentions terms `"china"` and `"trade"` in a tweet:
    - `"potus" twitter_user ["china","trade"] mentions`

- If **@potus** mentions terms `"china"` or `"trade"` in a tweet:
    - `?{"potis" twitter_user ["china"] mentions} ?{"potus" twitter_user ["trade"] mentions} or`
    - note: the `?{ }` are for short-circuit logic
        - if first value is true, the other doesn't get evaluated
    - infix equiv: `mentions(twitter_user("potus"), ["china"]) or mentions(twitter_user("potus"), ["trade"])`

- If a recent tweet containing **#economy** mentions oil and gas
    - `"#economy" twitter_search ["oil","gas"] mentions`
    - note: search command supports basic [twitter search operators](https://lifehacker.com/search-twitter-more-efficiently-with-these-search-opera-1598165519)

### News Mentions (For both Crypto and Stocks strategies) -- done.
- `news` accepts an object and returns a feed containing articles which fit description
    - argument: please see [language documentation](https://gitlab.com/strattyx-group/strategy-server/blob/master/cmds/language_documentation.md#news-command) (also notice endpoints)
- if news with TOPIC mentions oil
    - `{"topic":"world","title_mentions":"oil"} news`
    - TOPICS: http://api.strattyx.work/newsman/topics
- if News from this publisher mentions oil or natural gas
    - `{"publisher":"cnn", "title_mentions":"oil,natural gas"} news`
    - PUBLISHERS: http://api.strattyx.work/newsman/publishers
- if this NEWS SOURCE TYPE mentions oil and reserves
    - `{"category":"tv", "title_mentions":["oil","reserves"]} news`
    - News source type: http://api.strattyx.work/newsman/categories
- if well known news mentions (oil OR natural gas) AND reserves
    - `{"title_mentions":["oil,natural gas", "reserves"]} news`
- note: can also combine with `scrape_news` and `mentions` if needed

### Price (For Stock strategies)
- `price` gives the price of an asset at a given point in time in USD
- `exchange` gives the USD equivalent of one unit of given currency at given time

- if Microsoft stock price drops below 100
    - `now "msft" price 100 <`

### Price Change (For Stocks strategies)

- if Microsoft stock price has increased by more than $50 in past 3 days.
    - `now "msft" price now "3days" date - "msft" price - 50 >`
    - prefix/infix eqivalent : `price("msft", now()) - price("msft", now() - date("3days")) > 50`

- if Microsoft stock price has increased by more than 10% in past 30 mins.
    - `now "msft" price now "30mins" date - "msft" price - now "msft" price / .10 >`
    - prefix/infix equivalent: `(price("msft", now()) - price("msft", now() - date("30mins"))) / price("msft", now()) > .10`


## We will start this week: Needed for MVP 2. ( July 15 - July 22)

### Exchange Rate
- if one CAD goes above 6 CNY:
    - `now "cad" exchange now "cny" exchange / 6 >`
- if one CNY goes below 5 CAD:
    - `now "cad" exchange now "cny" exchange / 5 <`


<br>

### Exchange Rate Change
- if the value of Mexican Peso(currency1) relative to one  CAD(currency2) increases by more than 3 pesos:
    - `now "cad" exchange now "mxn" exchange / now "5days" date - "cad" exchange now "5days" date - "mxn" exchange / - 3 >`
- if the value of Mexican Peso(currency1) relative to one  CAD(currency2) Decreases by more than 3 pesos:
    - `now "cad" exchange now "mxn" exchange / now "5days" date - "cad" exchange now "5days" date - "mxn" exchange / - -3 <`
- if the ratio of one MXN(currency1) relative to one CAD(currency2) over the course of 5days(interval) Increases by more than 20%:
    -  `now "cad" exchange now "mxn" exchange / now "5days" date - "cad" exchange now "5days" date - "mxn" exchange / - now "cad" exchange now "mxn" exchange / / 0.20 >`
- if the ratio of one MXN(currency1) relative to one CAD(currency2) over the course of 5days(interval) Decreases by more than 20%
    - `now "cad" exchange now "mxn" exchange / now "5days" date - "cad" exchange now "5days" date - "mxn" exchange / - now "cad" exchange now "mxn" exchange / / -0.20 <`


## Needed for MVP 3 (not needed yet.)


### Volume
need to figure out units
- AAPL Volume:
    - `now "aapl" quote_equity "volume" dot`
- BTC Volume:
    - `now "btc" quote_coin "volume" dot`

### market cap
need to figure out units
- BTC Volume:
    - `now "btc" quote_coin "marketCap" dot`

### Sector Price Change
just putting thoughts here


### StrattyX Marketplace

----


# Combining Conditions
Plan for MVP is to allow users to combine conditions via `or`. There's no need to
worry about placement of the or's as the backend will optimize the strategy.
```
?{cond1} ?{cond2} ?{cond3} ?{cond4} or or or
```

----


## Not Needed For MVP

### Google News Mentions -- Axed google news sucks
- `gnews_topic` gives feeds containing stories in any of the topics on [news.google.com](https://news.google.com)
- `gnews_search` searches gnews for articles relevant to term and gives relevant feed
- `scrape_news` reads all the articles in the feed and gives requested data as the text
- `mentions` uses fuzzy string matching on the feed texts

`"WORLD" gnews_topic "text" scrape_news ["oil"] mentions`: if world news mentions term oil

- if https://news.google.com/search?q=tesla contains an article containing terms "big", "shareholder meeting" "demand"
    - `"tesla" gnews_search "text" scrape_news ["big", "shareholder meeting", "demand"] mentions`
### Absolute Value Exchange Rate Change -- can be made as `+cond or -cond`
- if Mexican Peso / Canadian Dollar changes by more than 20% (either direction) in past 5days (note exchange gives USD)
    ```
    now "mxn" exchange now "cad" exchange /
    now "5days" date - "mxn" exchange now "5days" date - "cad" exchange / -
    now "mxn" exchange now "cad" exchange / /
    abs 0.20 >
    ```
