const db = require("../db");

const mergeSql = (assetClass, symbol, data) => {
    // using mysql's REPLACE INTO to merge the data set with the table

    const assetClassEscaped = db.escape(assetClass);
    const symbolEscaped = db.escape(symbol);
    const values = data.map(point => '(' +
        [
            assetClassEscaped,
            symbolEscaped,
            db.escape(point.ts.toString()),
            db.escape(point.price || point.close),
            db.escape(point.high),
            db.escape(point.low),
            db.escape(point.volume),
            db.escape(point.marketCap),
        ].join(",") + ')')
        .join(",")
    return db.query(`REPLACE INTO quote (assetClass, symbol, ts, price, high24h, low24h, volume, marketCap) VALUES ${values}`);
}

module.exports = { mergeSql };
