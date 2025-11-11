# template-server
- templates allow users to generate code via a form-based UI similar to mobile app across all our platforms
- we plan to have an extension marketplace for users to buy more features
    - templates gives users an interfaces so that they can use these features
- By procedureally generating these on backend we don't have to worry about creating native UI's for every single feature
- Desktop/Web client has minor learning curve and this is important to bridge gap between it and mobile app


# Tech Spec
## Database
- `templates` table will get filled in when I get some time to generate templates
- templateId: `BIGINT` unique id
- title: `VARCHAR(50)` name of this template 
    - ie - Price
- subtitle: `TINYTEXT` description of template
    - ie - When the price reaches a certain value
- parameters: `JSON`? fields
    - see Parameters section
    - I recognize that the correct thing to do is to have separate sql table
    - However, I think this is painful to use as every time we need the template
    - We will need all the parameters and never just one
- form: `TEXT` what the user can see
- code: `TEXT` generated code
- return: `JSON` comma separated list of return types

## Parameters
Define what the fields should include
### Input 
- types: generally html input types
    - "disabled" : push button that does nothing (for now)
    - "dropdown" : dropdown selection (searchable would be nice),
    - "checkbox" : labelled t/f checkbox
    - "template" : requires template input (don't worry about this for now)

## Tooltip
- shows on hover
```JSON
{
    "Symbol" : {
        "tooltip" : "Select an equity symbol",
        "type" : "string",
        "input": {
            "type" : "text",
            "constraints" : [ "equity symbol", "no spaces" ]
        },
    },
    "Comparison" : {
        "tooltip" : "Should price be above or below sepecified value?",
        "type" : "string",
        "input" : {
            "type" : "dropdown",
            "options" : { // "text to display" : value generated
                "Above" : ">",
                "Below" : "<"
            }
        }
    },

    "Value" : {
        "tooltip" : "Unit Price in USD for comparison",
        "type" : "number",
        "input" : {
            "type" : "number",
            "constraints" : [ "positive", ]
        }
    }
}
```


## Form
Define the form that the user will see
- `{{}}` values will get replaced with appropriate input boxes
- Eventually we will want to start adding stuff to handle "constraints"
    - see desktop client spec for a longer list of constraints
    - this will include stock selection and stuff
- Save button == submit => send host code
- should be text/html, xss should be allowed as we will never take raw user input
```
When the price of...
{{Symbol}}
goes...
{{Comparison}}
${{Value}}
```

## Code Template
How to fill in the data from the form in order to generate code
- Values entered via `JSON.stringify()`
- this code gets sent back to frontend so that they can use in strategy
- template: `now {{Symbol}} price {{Value}} {{Comprison}} eval`
- return value: `now "aapl" price 230.5 ">" eval`
    - (after optimizer: `now "aapl" price 10.5 >`)

## Embed endpoint
- Pulls template data from database
- Generates Form
- when user enters data and presses save button... 
- Converts to code
- Passes Code to Host via [window.postMessage](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage)
- Host uses it in strategy
- `/embed/:templateId` will get proxied by frontend interface server
- scripts:
    - needs to be a function called `send()` that handles postMessage
    - inserted scripts must be at top of page so that they can be overloaded
    in the event of special cases (ie - interactive templates)

## Select Endpoint
shows a list of templates (title, subtitle) based on constraints
- can specifiy constraints on which extensions to show
    - available to user (always use this constraint, token must be provided via cookies or via query param)
    - return type(s) (query param)
        - query param: csv containing acceptable types
        - show templates with >= 1 return type in common
    - explicit list of template IDs (query param)


## In future we will want: 
- recursively allow user to use other templates to fill in blanks for current template
- We will need an embed that lets the user select an input based on what templates they have access to
- there will be an input type that opens a prompt to select another template as input
- convert from operator/extension metadata to templates