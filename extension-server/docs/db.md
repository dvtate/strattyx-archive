
## Extensions table 
```sql
CREATE TABLE extensions (
    extensionId BIGINT PRIMARY KEY,
    label VARCHAR(50) UNIQUE NOT NULL,
    subtitle TINYTEXT,
    uri VARCHAR(128) UNIQUE NOT NULL,
    parameters TEXT,
    template TINYTEXT,
    returnType VARCHAR(30) NOT NULL,
);
```

## Usage
Important for realtime events where we need to find all strategies that

```sql
CREATE TABLE extensionUsage (
    extensionId BIGINT REFERENCES extensions,
    strategyId BIGINT REFERENCES strategies,
    userId BIGINT REFERENCES strategies,
    arguments JSON
);
```


## Extension Market
```sql 
CREATE TABLE extensionListings (
    extensionId BIGINT REFERENCES extensions,
    markdown TEXT NOT NULL,
    numReviews INT UNSIGNED NOT NULL DEFAULT 0,
    avgReview DECIMAL(5, 3) UNSIGNED,
    sharedDate DATETIME NOT NULL
);
```
