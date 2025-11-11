# Condition Extension Metadata
- Title:
- Subtitle:
- Arguments: a dictionary of arguments

```
{
    "argument name" : {
        tooltip: what does this argument do?
        type: input type,
        input: {
            type: html input type,
        }
    }
}
```

### These can be automatically generated
- template: how it will get displayed in web ui
    - `"{{symbol}} price {{lookback_interval}}"`
- form: for selection of arguments that might not be in the template
    - `Symbol to use: {{symbol}}
        Lookback interval: {{lookback_interval}}`
- return type

# Things that we generate
- cacheable: tracks cache-miss ratios
- 


# Things we might allow
- toNl: this is harder because it's coming from a syntax tree and ideally would be a function
    - likely will use template to generate nl version


from this we get:
```sql
CREATE TABLE extensions (
    extensionId BIGINT PRIMARY KEY,
    title VARCHAR(32) NOT NULL,
    subtitle VARCHAR(150),
    arguments MEDIUMTEXT,
    template TEXT,
    form MEDIUMTEXT,
    returnType TINYTEXT,
);
```