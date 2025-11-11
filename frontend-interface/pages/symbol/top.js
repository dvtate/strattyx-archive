

const baseUrl = "https://strattyx-mobile-assets.s3.us-east-2.amazonaws.com/symbol-images";

const topEquity = [
    {
     name: 'Amazon.com Inc.',
     symbol: 'AMZN',
     type: 'equity',
   }, {
     name: 'Alphabet Inc.',
     symbol: 'GOOGL',
     type: 'equity',
   }, {
     name: 'Digital Turbine Inc.',
     symbol: 'APPS',
     type: 'equity',
   }, {
     name: 'Sunworks Inc.',
     symbol: 'SUNW',
     type: 'equity',
   }, {
     name: 'Conformis Inc.',
     symbol: 'CFMS',
     type: 'equity',
   }, {
     name: 'Aurora Cannabis Inc.',
     symbol: 'ACB',
     type: 'equity',
   }, {
     name: 'Advanced Micro Devices Inc.',
     symbol: 'AMD',
     type: 'equity',
   }, {
     name: 'Intelligent Systems Corporation',
     symbol: 'INS',
     type: 'equity',
   }, {
     name: 'Apple Inc.',
     symbol: 'AAPL',
     type: 'equity',
   }, {
     name: 'Uber Technologies',
     symbol: 'UBER',
     type: 'equity',
   }, {
     name: 'Lyft Inc.',
     symbol: 'LYFT',
     type: 'equity',
   }, {
     name: 'Match Group Inc.',
     symbol: 'MTCH',
     type: 'equity',
   }, {
     name: 'Twitter Inc.',
     symbol: 'TWTR',
     type: 'equity',
   }, {
     name: 'Alibaba Group Holding Limited',
     symbol: 'BABA',
     type: 'equity',
   }, {
     name: 'Tilray Inc.',
     symbol: 'TLRY',
     type: 'equity',
   }, {
     name: 'PayPal Holdings Inc.',
     symbol: 'PYPL',
     type: 'equity',
   }, {
     name: 'AT&T Inc.',
     symbol: 'T',
     type: 'equity',
   }, {
     name: 'Southwest Airlines Co.',
     symbol: 'LUV',
     type: 'equity',
   }, {
     name: 'Atlassian Corporation Plc',
     symbol: 'TEAM',
     type: 'equity',
   },
].map(s => {
    s.img = baseUrl +'/equity/' + s.symbol.toLowerCase() + '.png';
    return s;
});

const topCrypto = [
    {
        coinSymbol: 'BTC',
        name: 'Bitcoin',
        symbol: 'bitcoin',
        type: 'crypto',
    }, {
        coinSymbol: "BCH",
        name: "Bitcoin Cash",
        type: "crypto",
        symbol: "bitcoin-cash",
    }, {
        coinSymbol: "ETH",
        name: "Ethereum",
        type: "crypto",
        symbol: "ethereum",
    }, {
        coinSymbol: "ETC",
        name: "Ethereum Classic",
        type: "crypto",
        symbol: "ethereum-classic",
    }, {
        coinSymbol: "LTC",
        name: "Litecoin",
        type: "crypto",
        symbol: "litecoin",
    }, {
        coinSymbol: "ZRX",
        name: "0x",
        type: "crypto",
        symbol: "0x",
    }, {
        coinSymbol: "BAT",
        name: "Basic Attention Token",
        type: "crypto",
        symbol: "basic-attention-token",
    }, {
        coinSymbol: "USDC",
        name: "USD Coin",
        type: "crypto",
        symbol: "usd-coin",
    }, {
        coinSymbol: "ZEC",
        name: "Zcash",
        type: "crypto",
        symbol: "zcash",
    }, {
        coinSymbol: "DAI",
        name: "Dai",
        type: "crypto",
        symbol: "dai",
    }, {
        coinSymbol: "LINK",
        name: "Chainlink",
        type: "crypto",
        symbol: "chainlink",
    }, {
        coinSymbol: "BSV",
        name: "Bitcoin SV",
        type: "crypto",
        symbol: "bitcoin-cash-sv",
    }, {
        coinSymbol: "XRP",
        name: "XRP",
        type: "crypto",
        symbol: "ripple",
    }, {
        coinSymbol: "REP",
        name: "Augur",
        type: "crypto",
        symbol: "augur",
    }, {
        coinSymbol: "XLM",
        name: "Stellar Lumens",
        type: "crypto",
        symbol: "stellar"
    }, {
        coinSymbol: "EOS",
        name: "EOS",
        type: "crypto",
        symbol: "eos",
    },
].map(c => {
    c.img = baseUrl +'/crypto/' + c.coinSymbol.toLowerCase() + '.png';
    return c;
});

module.exports = (req, res) => {
    res.json(req.params.asset == 'equity' ? topEquity : topCrypto);
};
