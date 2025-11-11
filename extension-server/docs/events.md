
- need to make an early trigger ep here and on strategy server
- this way we can demonstrate realtime stuff with twitter

## **POST** `ext_server:/event/trigger/:extensionId`
- 3rd party calls ep
- we pull from db list of strategies using given extension
- call strategy trigger ep for all of them

## **POST** `strategy_server:/trigger/:strategyId`
- runs given strategy