
# RealTime
- we receive a invoke request from strategy server containing the stack and we have to convert it to the format expected by 3rd party (naming arguments)

### strategy server -> extension server

**POST** `{extension server}/invoke/realtime/:extensionId`:
- when need output of extension for user's strategy/syntax check
- body: 
```
{
    "stack" : [
        "aapl",
        34234234324523
    ]
}
```

### extension -> 3rd party

**POST** `{3rd party URI}/invoke/realtime`

- 3rd party expects named arguments
- body:
```
{
    "arguments" : {
        "symbol" : "aapl",
        "date" : 342342145323
    }
}
```

### Expected response
```
{
    "return" : 341,
    "errors" : [] || undefined,
    "resolutions" : [] || undefined
}
```

# Timeline
- Still not sure if this is way to go... 
- in this method we use essentally same format as realtime
- I think it might be better to remove ranges from the system in order to make it easier for 3rd parties to understand

**POST** `{extension server}/invoke/timeline/:extensionId`:
- body: 
```
{
    "stack" : [
        {
            '*' : {
                type: "value",
                value: "aapl"    
            }
        },
        {
            'start' : {
                type: "range",
                value: [,]
            }
        }
    ],
    ts: ,
    period: [,]
}
```

**POST** `{3rd party URI}/invoke/timeline/:extensionId`:
-  body:
```
{
    "arguments" : {
        "symbol" : {
            "ts" : epoch ms,
            "value" : "aapl",
        },
        "date" : {
            "ts" : epoch ms,
            "range" : [ epoch ms, epoch ms ]
        },
    },
    ts: ,
    period: [ , ]
}
```


### Expected return:
```
{
    "timeline" : {
        3432142134 : {
            "value" : 231
        },
    },
    "warns" : [],
    "resolutions" : []
}
```