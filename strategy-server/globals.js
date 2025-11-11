const config = {
    default: {
        env: "default",
        pw_salt: "",
        smtp_server: "",
        smtp_user: "",
        smtp_password: "",
        alphavantage_key: "",
        // won't use this in product
        gnews_key: "",

        // cache items for 2 mins
        cache_period: 2 * 60 * 1000,
        // run chron 2mins after it finished last
        chron_interval: 2 * 60 * 1000,
    },

    production: {
        env: "production",
        port: 80,

        db: {
            host: "",
            user: "",
            password: "",
            database: "",
        },
        ro_db: {
            host: "",
            user: "",
            password: "",
            database: "",
        },

        frontend_interface_url: "",
        strategy_server_url: "",
        broker_base_url: ":21815",
        quote_base_url: ":2731",
        newsman_base_url: "http://localhost:5050",
        extension_base_url: "",

        twitter_auth: {
            consumer_key: "",
            consumer_secret: "",
            access_token: "",
            access_token_secret: "",
        },


    },
    staging: {
        env: "staging",
        port: 19201,

        db: {
            host: "",
            user: "",
            password: "",
            database: "",
        },
        ro_db: {
            host: "",
            user: "",
            password: "",
            database: "",
        },

        frontend_interface_url: "http://",
        strategy_server_url: "http://:19201",
        broker_base_url: "http://:21815",
        quote_base_url: "http://:2731",

        // cba to host separately yet
        extension_base_url: "",


        // too expensive to host on staging server
        newsman_base_url: ":5050",

        twitter_auth: {
            consumer_key: "",
            consumer_secret: "",
            access_token: "",
            access_token_secret: "",
        },
    },
    development: {
        env: "development",
        port: 19201,

        db: {
            host: "localhost",
            user: "",
            password: "",
            database: "",
        },
        ro_db: {
            host: "localhost",
            user: "",
            password: "",
            database: "",
        },

        frontend_interface_url: "http://localhost:61815",
        strategy_server_url: "http://localhost:1920",
        broker_base_url: "http://localhost:21815",
        quote_base_url: "http://localhost:2731",
        newsman_base_url: "http://localhost:5050",
        extension_base_url: "http://localhost:4941",


        twitter_auth: {
            // TODO: switch to commercial plan
            consumer_key: "",
            consumer_secret: "",
            access_token: "",
            access_token_secret: "",
        },
    }
}

const env = process.env.NODE_ENV;
if (!config[env]) {
    console.log("Could not find configuration for environment '%s'. Please check NODE_ENV variable.", env);
    console.log("Possible values for NODE_ENV are: %s", Object.keys(config).filter(x => x !== "default").join(", "))
    process.exit(1);
}

const active = config.default;
Object.assign(active, config[env]);
module.exports = active;
