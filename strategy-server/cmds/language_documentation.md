# Interpreter:

### Resolutions (interpreter internals)
Provides data needed to generate push notifications for user to get meaningful
information from their strategy. As strategy is processed more data is added to
`state.resolutions`, and after the strategy is processed, the resolutions array
is converted into a push notification that the user can view to make informed
decisions about how to improve their algorithm. In the future this data could
be used to provide more advanced feedback/debugging to user.

```js
state.resolutions = [
    {
        command: ["cmd_name", arg1, arg2, etc.],
        resources: [
            {
                link: "url to find relevant resource",
                title: "link title",
                description: "link description",
                relevance: "Why is this relevant?",
            }
        ],
    },
    // ...
];
```

---
# Language:

## Basic Syntax
This language follows many of the same ideas introduced by [PostScript].


## Data Types
Language will support primitive javascript types
- boolean
- numbers
- strings
- objects
- feed arrays:
```json
[ {
        "meta": {
            "link": "url to text",
            "title": "title of text",
            "description": "summary of text",
            "date": 1243564,
        },
        "text": "the actual text the search will act on",
} ]
```
## Operator Documentation

### Logical operators: (logic.js)
- `<bool> !`: not operator, negates a boolean
    - 1 bool => 1 bool
- `<bool> <bool> &&`: [deprecated] and operator
    - 2 bools => 1 bool
- `<bool> <bool> ||`: [deprecated] or operator
    - 2 bools => 1 bool
- `?{expression} ?{expression} and`: short-circuit `&&`
    - evaluates first expression and only evaluates second expression if needed
    - expressions may already be cached by parse()
    - the expressions can also be strings and have same effect
- `?{expression} ?{expression} or`: short-circuit `||`
    - same behavior as `and` but logic of or
- `?{expression} not`: [Proposal]
    - slightly worse performance than `!`
    - very slightly better cache characteristics + ml analysis

### Math operators:
- `<value> <value> +`: add operator, attempts to add top 2 values
    - 2 numbers/strings/bools => 1 number/string
- `<value> <value> -`: minus operator
    - 2 numbers/bools => 1 number
- `<value> <value> *`: multiply operator
    - 2 numbers => 1 number
- `<value> <value> /`: divide operator
    - 2 numbers => 1 number
- `<number> abs`: absolute value operator, (calls Math.abs() on top of stack)
    - 1 number => 1 number

### Comparison operators:
- `<value> <value> ==`: check equality
    - 2 values => boolean
- `<value> <value> <`: check lt
    - 2 values => boolean
- `<value> <value> >`: check gt
    - 2 values => boolean
- `<value> <value> !=`: check ne
    - 2 values => boolean
- `<value> <value> >=`: check ge
    - 2 values => boolean
- `<value> <value> <=`: check le
    - 2 values => boolean

### Date Commands:
- `<value> date`: generate unix epoch millisecond
    - string: if `Date.parse()` doesn't work it tries to process it as a time period ('6days4yrs')
    - empty string: `Date.now()`
    - number: stack goes unmodified as it assumes it's a uem
- `now`: pushes current epoch millisecond (`Date.now()`) onto the stack

### Mentions Command:
- `<texts array> <terms array> mentions`: fuzzy string matching contains given sequence
    - texts array: texts must come as a **feed**
    - terms array: terms to search for
    - returns boolean if all the terms were found in any of the given texts

### RSS Command:
- `<url string> <key string> rss`: get text from rss **feed** using specific tags,
    - url: address to rss feed
    - key: item keys to search for
    - returns feed structure: described by the mentions command

### Google News Commands:
- `<headline> gnews_topic`: uses gnews to generate news **feed**
- `<query> gnews_search`: gets gnews search results as a **feed**
- will likely add more in future once we do more analysis of articles

### Twitter Commands:
- `<username> twitter_user`: gets user timeline as a **feed**
- `<query> twitter_search`: gets search results as a **feed**

### Scrape Command:
- `<feed> <scrape_value> scrape_news`: scrape a **feed** of news articles using newspaper python lib
    scrape value can be one of following

### Value Commands:
- `<time> <symbol> price`: gives price (usd) of symbol (equity) at given time (epoch ms)
- `<time> <symbol> exchange`: gives exchange rate (base usd) of symbol (currency/crypto) at given time (epoch ms)
- `<time> <symbol> quote_crypto`: gives stats for given cryptocurrency at given time
    - returns object
- `<time> <symbol> quote_equity`: gives stats for given stock at given time
    - returns object

### Misc Command:
- `<feed> <meta field> meta`: pulls value from meta data into text field for matching
- `<object> <member> dot`: gets given object/array member

### News Command:
- args object members from [here](https://gitlab.com/strattyx-group/newsman/blob/master/README.md#params)
- `<args obj> news`: returns feed containing latest news articles that satisfy filter requirements
    - args can include any of the following
        - mentions_title: mentions any of the given csv's
        - mentions_keywords: any of given csv's is in keywords
        - match_title: python `regex.search` on title (note python regex is fancy)
        - match_keywords: python `regex.search` on keywords (note python regex is fancy)
        - publisher: anything from ([`/newsman/publishers`](http://api.strattyx.work/newsman/publishers), csv combined w/ or)
        - topic: anything in given topic category ([`/newsman/topics`](http://api.strattyx.work/newsman/topics), csv combined w/ or)
        - category: anything from a categorized source ([`/newsman/categories`](http://api.strattyx.work/newsman/categories), csv combined w/ or)
        - include_summary: true/false, if you set this to true it makes the feed text into the summary
        - others that we shouldn't use yet:
            - computationally expensive: mentions_summary, mentions_text, match_summary, match_text,
            - no need?: count, offset, start_date, end_date,
            - not implemented?: include_text

- [ ] `<start ts> <end ts> <args obj> news_hist`: historic news feed



### AlphaVantage Sectors
- `<period> av_sectors`:
    - period is one of: `"realtime"`, `"1day"`, `"5day"`, `"1month"`, `"3month"`, `"ytd"`, `"1year"`, `"3year"`, `"5year"`, `"10year"`
    - `"realtime" av_sectors` returns: `{"Consumer Staples":-0.0004,"Communication Services":-0.0008,"Industrials":-0.0021,"Utilities":-0.003,"Real Estate":-0.0048,"Health Care":-0.0055000000000000005,"Financials":-0.0059,"Consumer Discretionary":-0.0063,"Materials":-0.0078000000000000005,"Information Technology":-0.0079,"Energy":-0.0116}`
    - sectors: "Consumer Staples", "Communication Services", "Industrials", "Utilities", "Real Estate", "Health Care", "Financials", "Consumer Discretionary", "Materials", "Information Technology", "Energy"
    - access individual sectors using `dot` operator
        - `"realtime" av_sectors "Industrials" dot` => -0.0021

### AlphaVantage Moving Average
- `<period int> <options obj> av_sma`, `av_ema`, `av_dema`, `av_tema`, `av_rsi`:
    - options:
        - interval: one of "1min", "5min", "15min", "30min", "60min", "daily", "weekly", "monthly"
        - symbol: name of equity data is from
        - type: price type to use ([close,open,high,low])
        - past: number of indices back to look
    - period: number of <options.interval>s to use in calculation
    - example: `10 {"interval":"daily","symbol":"aapl","type":"close","past":1} av_sma`
        - this gives aapl's daily closing SMA value for yesterday


### Preprocessors Macros:
- `... stk_to_arr:<n>`: 
    - puts top n elements into an array
    - ie:
        - before PPC: `1 2 3 4 stk_to_arr:4`
        - after PPC: `1 2 3 4 [] push push push push`
        - after parse: `[4,3,2,1]`
