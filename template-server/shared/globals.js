const config = {
    default: {
        env: "default",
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

        frontend_base_url: ":61815",
        strategy_server_url: "",
        broker_url: ":21815",
        quote_base_url: ":2731",
        newsman_base_url: ":5050",
    },
    staging: {
        env: "staging",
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

        frontend_base_url: "",
        strategy_server_url: ":192011",
        broker_url: ":21815",
        quote_base_url: ":2731",
        newsman_base_url: ":5050",
    },
    development: {
        env: "development",
        port: 19513,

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

        frontend_base_url: "http://localhost:61815",
        strategy_server_url: "http://localhost:19201",
        broker_url: "http://localhost:21815",
        quote_base_url: "http://localhost:2731",
        newsman_base_url: "http://localhost:5050",
    }
}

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
