

const config = {
    default: {
        env: "default",

        /* suspended? timeout? twitter?

        twitter_auth_hometimeline: {
            // developer account
            consumer_key: "",
            consumer_secret: "",
            access_token: "",
            access_token_secret: "",
            screen_name: "",
        },

        */

       twitter_auth_usertimeline: {
            // registered in tates name
            consumer_key: "",
            consumer_secret: "",
            access_token: "",
            access_token_secret: "",
            screen_name: "",
        },

        twitter_auth_hometimeline: {
            consumer_key: "",
            consumer_secret: "",
            access_token: "",
            access_token_secret: "",
            screen_name: "",
        }
    },

    production: {
        env: "production",
        port: 5050,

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
        extensions_server_url: "",
    },

    staging: {
        env: "staging",
        port: 5050,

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
        extensions_server_url: ":52420",
    },

    development: {
        env: "development",
        port: 20219,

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
        extensions_server_url: "http://localhost:52420",
    }

};

const env = process.env.NODE_ENV;
/* istanbul ignore next */
if (!config[env]) {
    console.log("Could not find configuration for environment '%s'. Please check NODE_ENV variable.", env);
    console.log("Possible values for NODE_ENV are: %s", Object.keys(config).filter(x => x !== "default").join(", "))
    process.exit(1);
}

const active = config.default;
Object.assign(active, config[env]);
module.exports = active;
