const CoinGecko = require("coingecko-api");
const cg = new CoinGecko();
const axios = require("axios");
const debug = require("debug")("quote:external:crypto");
const { mergeMemory } = require("../quote-memory/memory-historic");
const { mergeSql } = require("../quote-sql/cache");

const coingecko_range = "https://api.coingecko.com/api/v3/coins/bitcoin/market_chart/range";

/**
 * Executes an API call to Coingecko to fetch current coin data.
 * Handles errors. Formats the data.
 *
 * @param {Array<string>} symbols List of coingeckoIds to query
 *
 * @return {Array<{ ts: number, price: number, marketCap: number, volume: number,
 *      high24h: number, low24h: number, circulatingSupply: number, totalSupply: number}>} Quote
 *      ts:         timestamp of the data from the provider
 *      price:      current price
 *      marketCap:  market capitalization
 *      volume:     trade volume
 *      high24h:    highest price in the last 24 hours
 *      low24h:     lowest price in the last 24 hours
 *      circulatingSupply: amount of currency in circulation
 *      totalSupply: amount of currency in existence
 */
const getQuotesExternalCrypto = async (symbols) => {
    // get quotes for symbols
    const proms = symbols.map(async symbol => {
        const ret = await cg.coins.fetch(symbol.toLowerCase(), {
            localization: false,
            community_data: false,
        });

        /*
        data = {
            id: 'bitcoin',
            symbol: 'btc',
            name: 'Bitcoin',
            block_time_in_minutes: 10,
            categories: ['Cryptocurrency'],
            description:
                { en: 'Bitcoin is the first successful internet money based on peer-to-peer technology...' },
            links:
            {
                homepage: [Array],
                blockchain_site: [Array],
                official_forum_url: [Array],
                chat_url: [Array],
                announcement_url: [Array],
                twitter_screen_name: 'btc',
                facebook_username: 'bitcoins',
                bitcointalk_thread_identifier: null,
                telegram_channel_identifier: '',
                subreddit_url: 'https://www.reddit.com/r/Bitcoin/',
                repos_url: [Object]
            },
            image:
            {
                thumb: 'https://assets.coingecko.com/coins/images/1/thumb/bitcoin.png?1547033579',
                small: 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png?1547033579',
                large: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png?1547033579'
            },
            country_origin: '',
            genesis_date: '2009-01-03',
            market_cap_rank: 1,
            coingecko_rank: 1,
            coingecko_score: 89.958,
            developer_score: 94.582,
            community_score: 88.545,
            liquidity_score: 99.97,
            public_interest_score: 41.818,
            market_data:
            {
                current_price: [Object],
                roi: null,
                ath: [Object],
                ath_change_percentage: [Object],
                ath_date: [Object],
                market_cap: [Object],
                market_cap_rank: 1,
                total_volume: [Object],
                high_24h: [Object],
                low_24h: [Object],
                price_change_24h: -1197.1273385591,
                price_change_percentage_24h: -10.93957,
                price_change_percentage_7d: -20.50786,
                price_change_percentage_14d: -8.39441,
                price_change_percentage_30d: 10.51585,
                price_change_percentage_60d: 23.74389,
                price_change_percentage_200d: 171.64899,
                price_change_percentage_1y: 53.48706,
                market_cap_change_24h: -21724527592.329,
                market_cap_change_percentage_24h: -11.15386,
                price_change_24h_in_currency: [Object],
                price_change_percentage_1h_in_currency: [Object],
                price_change_percentage_24h_in_currency: [Object],
                price_change_percentage_7d_in_currency: [Object],
                price_change_percentage_14d_in_currency: [Object],
                price_change_percentage_30d_in_currency: [Object],
                price_change_percentage_60d_in_currency: [Object],
                price_change_percentage_200d_in_currency: [Object],
                price_change_percentage_1y_in_currency: [Object],
                market_cap_change_24h_in_currency: [Object],
                market_cap_change_percentage_24h_in_currency: [Object],
                total_supply: 21000000,
                circulating_supply: 17821400,
                last_updated: '2019-07-16T20:19:44.782Z'
            },
            public_interest_stats: { alexa_rank: 14533, bing_matches: 36500000 },
            status_updates: [],
            last_updated: '2019-07-16T20:19:44.782Z'
        }
        */

        /* istanbul ignore next */
        if (!ret || !ret.data || !ret.data.market_data) {
            debug("Error obtaining info from CoinGecko for %s", symbol);
            return undefined
        }

        const md = ret.data.market_data;
        return {
            symbol: ret.data.id,
            price: md.current_price.usd,
            marketCap: md.market_cap.usd,
            volume: md.total_volume.usd,
            high24h: md.high_24h.usd,
            low24h: md.low_24h.usd,
            circulatingSupply: md.circulating_supply,
            totalSupply: md.total_supply,
            ts: Date.parse(ret.data.last_updated)
        };
    });

    return (await Promise.all(proms)).filter(row => Boolean(row))
}

/**
 * Executes an API call to Coingecko to fetch point-in-time coin data.
 * Handles errors. Formats the data. Saves results to caches.
 *
 * @param {Array<string>} symbols List of coingeckoIds to query
 * @param {Date|int}      time    Date/Time of quote
 *
 * @return {Object} Quote
 */
const getQuoteHistoricExternalCrypto = async (symbol, time) => {
    debug("symbol to get history: %s @ %d", symbol, time);

    const dateString = new Date(time).toISOString();
    const date = dateString.substr(8, 2) + dateString.substr(4, 4) + dateString.substr(0, 4)
    // from 2019-07-19xxxxx to 19-07-2019

    // get quotes for symbols
    const ret = await cg.coins.fetchHistory(symbol.toLowerCase(), {
        localization: false,
        date,
    });

    // const data = {
    //     id: 'bitcoin-cash',
    //     symbol: 'bch',
    //     name: 'Bitcoin Cash',
    //     image:
    //     {
    //         thumb: 'https://assets.coingecko.com/coins/images/780/thumb/bitcoin_cash.png?1547034541',
    //         small: 'https://assets.coingecko.com/coins/images/780/small/bitcoin_cash.png?1547034541'
    //     },
    //     market_data:
    //     {
    //         current_price: { usd: 360.04991191128914, ... },
    //         market_cap: { usd: 6405041355.552298, ... },
    //         total_volume: { usd: 1818653928.8300762, ... }
    //     },
    //     community_data:
    //     {
    //         facebook_likes: null,
    //         twitter_followers: 938474,
    //         reddit_average_posts_48h: 3.708,
    //         reddit_average_comments_48h: 136.125,
    //         reddit_subscribers: 251928,
    //         reddit_accounts_active_48h: '1096.44'
    //     },
    //     developer_data:
    //     {
    //         forks: 485,
    //         stars: 808,
    //         subscribers: 151,
    //         total_issues: 0,
    //         closed_issues: 0,
    //         pull_requests_merged: 13,
    //         pull_request_contributors: 3,
    //         code_additions_deletions_4_weeks: [Object],
    //         commit_count_4_weeks: 166
    //     },
    //     public_interest_stats: { alexa_rank: 194293, bing_matches: 76500000 }
    // }


    /* istanbul ignore next */
    if (!ret || !ret.data || !ret.data.market_data) {
        debug("Error obtaining info from CoinGecko for %s @ %s: %o", symbol, date, ret ? ret.data || ret : ret);
        return
    }

    const md = ret.data.market_data;
    const dataPoint = {
        price: md.current_price.usd,
        marketCap: md.market_cap.usd,
        volume: md.total_volume.usd,
        ts: Date.parse(ret.data.last_updated)
    };

    // merge with memory cache
    mergeMemory("crypto", symbol, [dataPoint]);

    // merge with sql cache
    mergeSql("crypto", symbol, [dataPoint]);

    return dataPoint;
}

/**
 * Executes an API call to Coingecko to fetch quotes within a period.
 * Handles errors. Formats the data. Saves results to caches.
 *
 * @param {Array<string>} symbols List of coingeckoIds to query
 * @param {int}           start   Timestamp (ms) of beginning of period
 * @param {int}           end     Timestamp (ms) of end of period
 *
 * @return {Array<Object>} Quotes
 */
const getHistoryExternalCrypto = async (symbol, start, end) => {
    const unixStart = Math.round(start / 1000);
    const unixEnd = Math.round(end / 1000);
    debug("symbol to get history: %s, from %d to %d", symbol, unixStart, unixEnd);

    const data = await axios.get(`${coingecko_range}?vs_currency=usd&from=${unixStart}&to=${unixEnd}`)
        .then(resp => resp.data)
        .catch(/* istanbul ignore next */ error => error.response.data);

    /*
    data = {
        "prices": [
            [
                1546300800000,
                3692.5315655246986
            ],
            [
                1546387200000,
                3794.2642537397164
            ],
            [
                1546473600000,
                3872.1721842228935
            ]
        ],
        "market_caps": [
            [
                1546300800000,
                64422635599.72896
            ],
            [
                1546387200000,
                66188448932.14009
            ],
            [
                1546473600000,
                67643304990.47443
            ]
        ],
        "total_volumes": [
            [
                1546300800000,
                2991427568.3035398
            ],
            [
                1546387200000,
                2689877851.31483
            ],
            [
                1546473600000,
                3263469039.3230205
            ]
        ]
    }
    */

    /* istanbul ignore next */
    if (!data || !data.prices || !data.market_caps || !data.total_volumes) {
        debug("Bad response from CoinGecko: %o", data);
        return
    }
    const dataTransposed = data.prices.map((pricePoint, idx) => {
        const [ts, price] = pricePoint;
        const marketCap = data.market_caps[idx][1];
        const volume = data.total_volumes[idx][1];
        return { ts, price, marketCap, volume }
    })

    // merge with memory cache
    mergeMemory("crypto", symbol, dataTransposed);

    // merge with sql cache
    mergeSql("crypto", symbol, dataTransposed);

    return dataTransposed;
}

module.exports = { getQuotesExternalCrypto, getQuoteHistoricExternalCrypto, getHistoryExternalCrypto };
