const { alphavantage_key } = require('../../globals');
const alpha = require('alphavantage')({ key: alphavantage_key });
//const AlphaVantage = require("../../api/alphavantage");
const debug = require('debug')('frontend:symbol');
const db = require("../../db");

const isCrypto = {
    coinbase: true,
    cryptosim: true,
    hitbtc: true,
    bitfinex: true,
    binance: true,
};

const fiatList = [
    { symbol: "AED", name: "United Arab Emirates Dirham", type: "fiat" },
    { symbol: "AFN", name: "Afghan Afghani", type: "fiat" },
    { symbol: "ALL", name: "Albanian Lek", type: "fiat" },
    { symbol: "AMD", name: "Armenian Dram", type: "fiat" },
    { symbol: "ANG", name: "Netherlands Antillean Guilder", type: "fiat" },
    { symbol: "AOA", name: "Angolan Kwanza", type: "fiat" },
    { symbol: "ARS", name: "Argentine Peso", type: "fiat" },
    { symbol: "AUD", name: "Australian Dollar", type: "fiat" },
    { symbol: "AWG", name: "Aruban Florin", type: "fiat" },
    { symbol: "AZN", name: "Azerbaijani Manat", type: "fiat" },
    { symbol: "BAM", name: "Bosnia-Herzegovina Convertible Mark", type: "fiat" },
    { symbol: "BBD", name: "Barbadian Dollar", type: "fiat" },
    { symbol: "BDT", name: "Bangladeshi Taka", type: "fiat" },
    { symbol: "BGN", name: "Bulgarian Lev", type: "fiat" },
    { symbol: "BHD", name: "Bahraini Dinar", type: "fiat" },
    { symbol: "BIF", name: "Burundian Franc", type: "fiat" },
    { symbol: "BMD", name: "Bermudan Dollar", type: "fiat" },
    { symbol: "BND", name: "Brunei Dollar", type: "fiat" },
    { symbol: "BOB", name: "Bolivian Boliviano", type: "fiat" },
    { symbol: "BRL", name: "Brazilian Real", type: "fiat" },
    { symbol: "BSD", name: "Bahamian Dollar", type: "fiat" },
    { symbol: "BTN", name: "Bhutanese Ngultrum", type: "fiat" },
    { symbol: "BWP", name: "Botswanan Pula", type: "fiat" },
    { symbol: "BZD", name: "Belize Dollar", type: "fiat" },
    { symbol: "CAD", name: "Canadian Dollar", type: "fiat" },
    { symbol: "CDF", name: "Congolese Franc", type: "fiat" },
    { symbol: "CHF", name: "Swiss Franc", type: "fiat" },
    { symbol: "CLF", name: "Chilean Unit of Account UF", type: "fiat" },
    { symbol: "CLP", name: "Chilean Peso", type: "fiat" },
    { symbol: "CNH", name: "Chinese Yuan Offshore", type: "fiat" },
    { symbol: "CNY", name: "Chinese Yuan", type: "fiat" },
    { symbol: "COP", name: "Colombian Peso", type: "fiat" },
    { symbol: "CUP", name: "Cuban Peso", type: "fiat" },
    { symbol: "CVE", name: "Cape Verdean Escudo", type: "fiat" },
    { symbol: "CZK", name: "Czech Republic Koruna", type: "fiat" },
    { symbol: "DJF", name: "Djiboutian Franc", type: "fiat" },
    { symbol: "DKK", name: "Danish Krone", type: "fiat" },
    { symbol: "DOP", name: "Dominican Peso", type: "fiat" },
    { symbol: "DZD", name: "Algerian Dinar", type: "fiat" },
    { symbol: "EGP", name: "Egyptian Pound", type: "fiat" },
    { symbol: "ERN", name: "Eritrean Nakfa", type: "fiat" },
    { symbol: "ETB", name: "Ethiopian Birr", type: "fiat" },
    { symbol: "EUR", name: "Euro", type: "fiat" },
    { symbol: "FJD", name: "Fijian Dollar", type: "fiat" },
    { symbol: "FKP", name: "Falkland Islands Pound", type: "fiat" },
    { symbol: "GBP", name: "British Pound Sterling", type: "fiat" },
    { symbol: "GEL", name: "Georgian Lari", type: "fiat" },
    { symbol: "GHS", name: "Ghanaian Cedi", type: "fiat" },
    { symbol: "GIP", name: "Gibraltar Pound", type: "fiat" },
    { symbol: "GMD", name: "Gambian Dalasi", type: "fiat" },
    { symbol: "GNF", name: "Guinean Franc", type: "fiat" },
    { symbol: "GTQ", name: "Guatemalan Quetzal", type: "fiat" },
    { symbol: "GYD", name: "Guyanaese Dollar", type: "fiat" },
    { symbol: "HKD", name: "Hong Kong Dollar", type: "fiat" },
    { symbol: "HNL", name: "Honduran Lempira", type: "fiat" },
    { symbol: "HRK", name: "Croatian Kuna", type: "fiat" },
    { symbol: "HTG", name: "Haitian Gourde", type: "fiat" },
    { symbol: "HUF", name: "Hungarian Forint", type: "fiat" },
    { symbol: "IDR", name: "Indonesian Rupiah", type: "fiat" },
    { symbol: "ILS", name: "Israeli New Sheqel", type: "fiat" },
    { symbol: "INR", name: "Indian Rupee", type: "fiat" },
    { symbol: "IQD", name: "Iraqi Dinar", type: "fiat" },
    { symbol: "IRR", name: "Iranian Rial", type: "fiat" },
    { symbol: "ISK", name: "Icelandic Krona", type: "fiat" },
    { symbol: "JEP", name: "Jersey Pound", type: "fiat" },
    { symbol: "JMD", name: "Jamaican Dollar", type: "fiat" },
    { symbol: "JOD", name: "Jordanian Dinar", type: "fiat" },
    { symbol: "JPY", name: "Japanese Yen", type: "fiat" },
    { symbol: "KES", name: "Kenyan Shilling", type: "fiat" },
    { symbol: "KGS", name: "Kyrgystani Som", type: "fiat" },
    { symbol: "KHR", name: "Cambodian Riel", type: "fiat" },
    { symbol: "KMF", name: "Comorian Franc", type: "fiat" },
    { symbol: "KPW", name: "North Korean Won", type: "fiat" },
    { symbol: "KRW", name: "South Korean Won", type: "fiat" },
    { symbol: "KWD", name: "Kuwaiti Dinar", type: "fiat" },
    { symbol: "KYD", name: "Cayman Islands Dollar", type: "fiat" },
    { symbol: "KZT", name: "Kazakhstani Tenge", type: "fiat" },
    { symbol: "LAK", name: "Laotian Kip", type: "fiat" },
    { symbol: "LBP", name: "Lebanese Pound", type: "fiat" },
    { symbol: "LKR", name: "Sri Lankan Rupee", type: "fiat" },
    { symbol: "LRD", name: "Liberian Dollar", type: "fiat" },
    { symbol: "LSL", name: "Lesotho Loti", type: "fiat" },
    { symbol: "LYD", name: "Libyan Dinar", type: "fiat" },
    { symbol: "MAD", name: "Moroccan Dirham", type: "fiat" },
    { symbol: "MDL", name: "Moldovan Leu", type: "fiat" },
    { symbol: "MGA", name: "Malagasy Ariary", type: "fiat" },
    { symbol: "MKD", name: "Macedonian Denar", type: "fiat" },
    { symbol: "MMK", name: "Myanma Kyat", type: "fiat" },
    { symbol: "MNT", name: "Mongolian Tugrik", type: "fiat" },
    { symbol: "MOP", name: "Macanese Pataca", type: "fiat" },
    { symbol: "MRO", name: "Mauritanian Ouguiya (pre-2018)", type: "fiat" },
    { symbol: "MRU", name: "Mauritanian Ouguiya", type: "fiat" },
    { symbol: "MUR", name: "Mauritian Rupee", type: "fiat" },
    { symbol: "MVR", name: "Maldivian Rufiyaa", type: "fiat" },
    { symbol: "MWK", name: "Malawian Kwacha", type: "fiat" },
    { symbol: "MXN", name: "Mexican Peso", type: "fiat" },
    { symbol: "MYR", name: "Malaysian Ringgit", type: "fiat" },
    { symbol: "MZN", name: "Mozambican Metical", type: "fiat" },
    { symbol: "NAD", name: "Namibian Dollar", type: "fiat" },
    { symbol: "NGN", name: "Nigerian Naira", type: "fiat" },
    { symbol: "NOK", name: "Norwegian Krone", type: "fiat" },
    { symbol: "NPR", name: "Nepalese Rupee", type: "fiat" },
    { symbol: "NZD", name: "New Zealand Dollar", type: "fiat" },
    { symbol: "OMR", name: "Omani Rial", type: "fiat" },
    { symbol: "PAB", name: "Panamanian Balboa", type: "fiat" },
    { symbol: "PEN", name: "Peruvian Nuevo Sol", type: "fiat" },
    { symbol: "PGK", name: "Papua New Guinean Kina", type: "fiat" },
    { symbol: "PHP", name: "Philippine Peso", type: "fiat" },
    { symbol: "PKR", name: "Pakistani Rupee", type: "fiat" },
    { symbol: "PLN", name: "Polish Zloty", type: "fiat" },
    { symbol: "PYG", name: "Paraguayan Guarani", type: "fiat" },
    { symbol: "QAR", name: "Qatari Rial", type: "fiat" },
    { symbol: "RON", name: "Romanian Leu", type: "fiat" },
    { symbol: "RSD", name: "Serbian Dinar", type: "fiat" },
    { symbol: "RUB", name: "Russian Ruble", type: "fiat" },
    { symbol: "RUR", name: "Old Russian Ruble", type: "fiat" },
    { symbol: "RWF", name: "Rwandan Franc", type: "fiat" },
    { symbol: "SAR", name: "Saudi Riyal", type: "fiat" },
    { symbol: "SBDf", name: "Solomon Islands Dollar", type: "fiat" },
    { symbol: "SCR", name: "Seychellois Rupee", type: "fiat" },
    { symbol: "SDG", name: "Sudanese Pound", type: "fiat" },
    { symbol: "SEK", name: "Swedish Krona", type: "fiat" },
    { symbol: "SGD", name: "Singapore Dollar", type: "fiat" },
    { symbol: "SHP", name: "Saint Helena Pound", type: "fiat" },
    { symbol: "SLL", name: "Sierra Leonean Leone", type: "fiat" },
    { symbol: "SOS", name: "Somali Shilling", type: "fiat" },
    { symbol: "SRD", name: "Surinamese Dollar", type: "fiat" },
    { symbol: "SYP", name: "Syrian Pound", type: "fiat" },
    { symbol: "SZL", name: "Swazi Lilangeni", type: "fiat" },
    { symbol: "THB", name: "Thai Baht", type: "fiat" },
    { symbol: "TJS", name: "Tajikistani Somoni", type: "fiat" },
    { symbol: "TMT", name: "Turkmenistani Manat", type: "fiat" },
    { symbol: "TND", name: "Tunisian Dinar", type: "fiat" },
    { symbol: "TOP", name: "Tongan Pa'anga", type: "fiat" },
    { symbol: "TRY", name: "Turkish Lira", type: "fiat" },
    { symbol: "TTD", name: "Trinidad and Tobago Dollar", type: "fiat" },
    { symbol: "TWD", name: "New Taiwan Dollar", type: "fiat" },
    { symbol: "TZS", name: "Tanzanian Shilling", type: "fiat" },
    { symbol: "UAH", name: "Ukrainian Hryvnia", type: "fiat" },
    { symbol: "UGX", name: "Ugandan Shilling", type: "fiat" },
    { symbol: "USD", name: "United States Dollar", type: "fiat" },
    { symbol: "UYU", name: "Uruguayan Peso", type: "fiat" },
    { symbol: "UZS", name: "Uzbekistan Som", type: "fiat" },
    { symbol: "VND", name: "Vietnamese Dong", type: "fiat" },
    { symbol: "VUV", name: "Vanuatu Vatu", type: "fiat" },
    { symbol: "WST", name: "Samoan Tala", type: "fiat" },
    { symbol: "XAF", name: "CFA Franc BEAC", type: "fiat" },
    { symbol: "XAG", name: "Silver Ounce", type: "fiat" },
    { symbol: "XAU", name: "Gold Ounce", type: "fiat" },
    { symbol: "XCD", name: "East Caribbean Dollar", type: "fiat" },
    { symbol: "XDR", name: "Special Drawing Rights", type: "fiat" },
    { symbol: "XOF", name: "CFA Franc BCEAO", type: "fiat" },
    { symbol: "XPF", name: "CFP Franc", type: "fiat" },
    { symbol: "YER", name: "Yemeni Rial", type: "fiat" },
    { symbol: "ZAR", name: "South African Rand", type: "fiat" },
    { symbol: "ZMW", name: "Zambian Kwacha", type: "fiat" },
    { symbol: "ZWL", name: "Zimbabwean Dollar", type: "fiat" },
];
const coinList = [
    { symbol: "BTC", name: "Bitcoin", type: "crypto" },
    { symbol: "BCH", name: "Bitcoin Cash", type: "crypto" },
    { symbol: "ETH", name: "Ethereum", type: "crypto" },
    { symbol: "ETC", name: "Ethereum Classic", type: "crypto" },
    { symbol: "LTC", name: "Litecoin", type: "crypto" },
    { symbol: "ZRX", name: "Ox", type: "crypto" },
    { symbol: "BAT", name: "Basic Attention Token", type: "crypto" },
    { symbol: "USCD", name: "USD Coin", type: "crypto" },
    { symbol: "ZEC", name: "Zcash", type: "crypto" },
    { symbol: "DAI", name: "Dai", type: "crypto" },
    { symbol: "LINK", name: "Chainlink", type: "crypto" },
    { symbol: "BSV", name: "Bitcoin SV", type: "crypto" },
    { symbol: "XRP", name: "XRP", type: "crypto" },
    { symbol: "REP", name: "Augur", type: "crypto" },
    { symbol: "XLM", name: "Stellar Lumens", type: "crypto" },
    { symbol: "EOS", name: "EOS", type: "crypto" },
];


module.exports = async (req, res) => {
    /* possible combinations:
    GET /symbol/list/firm/[firm]
    GET /symbol/list/asset/equity
    GET /symbol/list/asset/crypto
    GET /symbol/list/asset/fiat
    */

    const type = req.params.type
    let firm = "";
    let asset = "";
    if (type === "firm") {
        firm = req.params.p
    } else if (type === "asset") {
        asset = req.params.p
        if (asset !== "equity" && asset !== "crypto" && asset !== "fiat") {
            return res.status(400).send(`Invalid asset "${asset}"; Asset must be "equity" or "crypto" or "fiat"`)
        }
    } else {
        return res.status(400).send(`Invalid domain "${type}"; Domain must be "firm" or "asset"`)
    }
    if (!req.query.q) return res.status(400).send("Search term must have at least one character")
    const search = req.query.q.toLowerCase();

    const resultList = []

    if (isCrypto[firm]) {
        coinList.filter(s =>
            s.symbol.toLowerCase().startsWith(search)
            || s.name.toLowerCase().includes(search))
            .forEach(s => resultList.push(s))
    }

    // searching coins
    if (asset === "crypto") {
        const getCoins = await db.queryProm(`SELECT coingeckoSymbolId, symbol, name, low_24h, high_24h FROM cryptoMarkets
            WHERE symbol LIKE ? OR name LIKE ?`,
            [`${search}%`, `%${search}%`], true);
        /* istanbul ignore next */
        if (getCoins instanceof Error) return res.status(500).send(getCoins.message);

        getCoins.forEach(r => resultList.push({
            symbol: r.coingeckoSymbolId,
            coinSymbol: r.symbol,
            name: r.name,
            type: "crypto",
            quoteLow24h: r.low_24h,
            quoteHigh24h: r.high_24h
        }))
    }

    // searching stocks
    if ((firm && !isCrypto[firm]) || asset === "equity") {
        const rawList = await alpha.data.search(search)
        /* istanbul ignore next */
        if (!rawList.bestMatches || rawList.bestMatches.length == undefined) {
            debug("No bestMatches result from Alpha Vantange, got instead: %O", rawList);
            return res.status(500).send("Error retrieving symbol list")
        }

        // can't trade mutual funds so they shouldn't be listed...
        rawList.bestMatches
            .filter(s => s["3. type"] != "Mutual Fund")
            .filter(s => !s["1. symbol"].match(/.+[.-].+/)) // can't quote these
            .map(s => ({
                symbol: s["1. symbol"],
                name: s["2. name"],
                type: "equity",
            }))
            .forEach(s => resultList.push(s));
    }

    // searching currencies
    if ((firm && !isCrypto[firm]) || asset === "fiat") {
        fiatList.filter(s =>
            s.symbol.toLowerCase().startsWith(search)
            || s.name.toLowerCase().includes(search))
            .forEach(s => resultList.push(s))
    }

    debug("Search for %s in %s returns: %o", search, req.params.p, resultList.map(s => s.symbol));
    return res.send(resultList)
}
