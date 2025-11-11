# THIS IS NOW OUTDATED

```js
{
  title: 'RSI',
  subtitle: 'Relative Strength Index',
  in: 2,
  out: 1,
  hidden: false
  dynamic: true,
  static: false,
  nl: [Function: nl],
  params: {
    Period: {
      tooltip: 'number of days to lookback',
      type: 'number',
      input: {
            type: "number", 
            constraints: [
                "positive",
                "whole"
            ],
        }
    },
    Symbol: {
        tooltip: 'symbol for equity',
        type: 'string,text',
        input: {
            type: "text",
            constraints: [ "not empty" ]
        }
    }
  },
  category: 'Technical Indicators',
  template: '{{symbol}} RSI {{period}} days',
  syntax: '{{period}} {{symbol}} av_rsi',
  returns: 'number',
  tests: [ 0.001, 99.99 ]
}
```

### Categories
- Literals: 
- Indicators:
- Feeds:
- Math:
- Comparisons:
- Logic:
- Developer Tools:

### Constraints
* text:
    - not empty: 
    - no spaces: 
    - valid date: !isNaN(Date.parse(str))
    - regex: valid regular expression
    - JSON array : JSON.parse(s) instanceof Array
* numbers:
    - positive
    - whole
* 

### Types
* any: 
* string: 
* list: ordered list of values
* object: named values
* feed: special type of array

### Input types:
- valid html input type: use it
- constraints: warn user when invalid
- 

### Form input
- input type button+extensionId
- 
