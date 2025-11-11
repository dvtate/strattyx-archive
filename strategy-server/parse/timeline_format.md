# Timeline Object
Timelines will come as an object with timestamps as keys and bools as values.
```js
{ // timeline object
    default: false,
    123123123: true,
    123234234: true,
}
```

# Timestamp Keys
In addition to epoch milliseconds, there are also keys with special meaning.

### `*`:
The star timestamp signifies the result of a constant expression.
This timestamp will never appear with other timestamps.

**Example Condition:** `"1999-1-1" date 0 ==`

```js
{
    '*' : false,
}
```

### `default`:
Value given for any timestamp not specified

**Example Condition:** `"potis" twitter_user ["economy"] mentions`
Sometimes the feed is empty
```js
{
    default: false,
    23423414432: true,
    34243234134: false,
    34234123134: false,
    34234234214: true,
}
```

### `start`:
Starts at initial value, every timestamp that follows changes that value.

**Example Condition:** `now "2019-6-19" date <`

```js
{
    start: true,
    2: false,
    5: true,
}
```

### `start` + `default`:
This shouldn't happen often however when start and default are both defined,
start behaves just like another timestamp in the behavior for default.

# When does condition trigger?
Action is triggered only when the condition goes from false to true.
In addition, for retail users, the system only trades the same sets of stocks

# Using Preview API endpoints


### **POST** `https://api.strattyx.work/strategy/preview/new`:
Body:
conditions should be in order Buy and Sell
```js
body: {
    conditions: [
        "\"WORLD\" gnews_topic [\"trump\"] mentions",
        "\"realDonaldTrump\" twitter_user [\"economy\"] mentions"
    ],
    symbol: "btc",
    symbolType: "coin"
}
```
` ==> id`
This should send you an Id to use for the next step

### **GET** `https://api.strattyx.work/strategy/preview/get/:id`:
- id: id received from post

if the strategy is completed it will give:
```js
{
    timestamp: 323421342324,
    timelines: [
        {buy condition timeline object},
        {sell conditions timeline object}
    ],
    prices: {
        21321313: 323.2332,
        23423423:  234.234,
        ... timestamp: value,
        ...
    }
}
```

**Note:** the timestamp value will always be defined, however
due to server load/processing time, the other components may take more time to
generate and thus you have to re-run the query until all 3 are defined.



When buy condition is true we simulate a purchase and only sell when sell condition is true.


