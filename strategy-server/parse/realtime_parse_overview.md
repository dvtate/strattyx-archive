# How does basic realtime condition parse work

## State
- The interpreter reads conditions left to right, storeing information in an object
  called `state` as it goes
- `state.stack`: condition langauge is postfix and stack-based
- `state.resolutions`: data that might be useful to user
- `state.options`: stores options parameter

## Cache
- prevents identical conditions from getting parsed
- object that stores output of parse
- there are cases where the cache won't get used
- we economy of scale because of this
```
let cache = {
    "condition expression" : {
        ts: date when cached,
        result: return value
    }
};
```

## Tokenizer (`parse/tokenizer.js`):
- splits condition into tokens
- primarily splits by spaces, but also identifies json components and strings to prevent them from being split into multiple tokens

## Literals (aka special-tokens `parse/tokens/*`)
- tokens that follow a pattern and are used to generate values
- O(N) lookup time where N is number of special-tokens defined by language
- they behave like operators, however they're use is more like a literal
- example: infastructure currently only used by nested conditions `?{ ... }`
    - fyi these are required to make short-circuit logic operate correctly
- could be useful if we wanted more sophistocated language features and cared less about performance

## JSON
- For tokens that are not commands or special tokens, `JSON.parse` is called to convert them into a javascript value
- example: `"hello"`, `-1.2343`, `[{"meta":{},"text":"hi"}]`

## Operators/Commands ()
- stored in a dict/object in `parse/cmds.js`( O(1) lookup time )
- when matched calls a function that acts on the state

## Parseing
- tokenize condition
- for each token from left to right
    - figure out what it is
        - operator:
            - call operator function
            - have it modify state appropriately
        - special token/literal:
            - call relevant token's function and it will modift state
        - else:
            - call json.parse on the token
                - throw if it fails
            - push output onto state.stack
- return `{ bool: !!state.stack.top(), state: state }`


## Preprocessor (`parse/preprocessor.js`)
- currently not used
- if we wanted to add support for preprocessor macros
- ie - `$sym` => `'aapl'`
- needs to be separate component for improved caching characteristics in `parse()`
