## Preplanning
- This document outlines a method by which we can generate a timeline for the state
of a condition expression
- Process Overview:
    - instead of using a 1D stack, the stack elements will be objects with timestamps as their keys
    - duplicate commands will be made for operating w/ different stack
    -
- Pros:
    - only requires condition expression to be parsed once
    - can collect resolution data for every single transition event
    - path of least resistance
    - should be easiest to optimize
- Cons:
    - requires modification of existing code (potentially minor performance decrease)
        - could potentially be offset by moving command metadata to separate object
    - not a elegant solution to the problem (as you not surprising)
        - will need to have code for specific cases that will be kinda ugly
    - Although performance better than processing condition for every single time interval,
      it will still be significantly worse than a single parse
    - Creating a system that can actually solve the
    - exponential growth rate


## Stack:
- stack becomes array of object containing values at given timestamps
- undefined timestamp == at all times


```js
// stack has three items
state.stack  = [
    {
        // this value is either a constant or the result of a constant expression
        "*" : {
            type: "value",
            value: "elonmusk",
        }
    },
    {   // there is a different value at every timestamp
        // this is likely a result of operating with the `now` operator
        "start": {
            // this value is a linear range from 0 at starting timestamp and 2000000 at end
            type: "range",
            value: [ 2000, 0 ],
            ts_range: [ 0, 123456789 ],
        },

        // after this timestamp the value changes to use a different range
        123456789: {
            type: "range",
            value: [ 0, 2000 ],
            ts_range: [123456789, 987654321 ],
        },
    },
    { //
        // applies to any timestamp there isn't a value defined
        "default": {
            type: "value",
            value: [],
            ts: "default",
        },

        123456789: { // value given at a specific instance
            type: "value",
            value: [{
                meta: {
                    link: "example.com",
                    ...
                },
                text: "words from the article"
            }],
            ts: 123456789,
        },

    }
];
```
